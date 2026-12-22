from database.supabase_client import get_supabase_client
from database.authorization import require_government

from resource_allocation.disaster_allocation_service import (
    allocate_disaster_resources
)

from resource_allocation.disaster_reallocation_service import (
    reallocate_disaster_resources
)

from getpass import getpass
import json


# 1. Government authentication

email = input("Enter Government account email: ").strip()
password = getpass("Enter password: ")

supabase = get_supabase_client()

auth = supabase.auth.sign_in_with_password({
    "email": email,
    "password": password
})

client = require_government(
    auth.session.access_token
)

print("\nGovernment authorization verified.")


# 2. Retrieve test disaster

disasters = (
    client.table("disasters")
    .select("id")
    .eq("name", "TEST - Ballari Flood")
    .execute()
).data

assert len(disasters) == 1

disaster_id = disasters[0]["id"]


# 3. Verify current assessment inputs

villages = (
    client.table("affected_villages")
    .select("*")
    .eq("disaster_id", disaster_id)
    .execute()
).data

assert len(villages) == 2

village_lookup = {
    village["village_name"]: village
    for village in villages
}

expected_inputs = {
    "TEST Village A": {
        "affected_population": 850,
        "injured_people": 70,
        "infrastructure_damage": 8.5,
        "hazard_intensity": 9
    },
    "TEST Village B": {
        "affected_population": 400,
        "injured_people": 20,
        "infrastructure_damage": 5,
        "hazard_intensity": 6
    }
}

assert set(village_lookup) == set(expected_inputs)

for name, fields in expected_inputs.items():

    assert village_lookup[name]["approved_report_id"] is not None

    for field, expected_value in fields.items():

        actual_value = village_lookup[name][field]

        assert actual_value == expected_value, (
            f"{name}: {field} expected "
            f"{expected_value}, received {actual_value}"
        )

print("\nAssessment input validation: PASSED")


# 4. Generate initial allocation

previous_result = allocate_disaster_resources(
    client,
    disaster_id,
    days=1
)

assert previous_result["plan_only"] is True

assert previous_result["available_inventory"] == {
    "food": 3000,
    "water": 3000,
    "medical": 20
}

expected_demand = {
    "food": 3750,
    "water": 3750,
    "medical": 9
}

expected_shortages = {
    "food": 750,
    "water": 750,
    "medical": 0
}

for resource, shortage in expected_shortages.items():

    allocation = previous_result[
        "optimized_allocations"
    ][resource]

    assert allocation["solver_status"] == "Optimal"

    assert sum(
        allocation["unmet_demand"].values()
    ) == shortage

    assert allocation["total_allocated"] == (
        expected_demand[resource] - shortage
    )

print("\nInitial allocation: PASSED")


# 5. Retrieve test relief centre

centres = (
    client.table("relief_centres")
    .select("id")
    .eq("centre_name", "TEST Relief Centre A")
    .execute()
).data

assert len(centres) == 1

centre_id = centres[0]["id"]

assert centre_id == (
    "fe823ac9-7f96-4b58-ab35-c1fa4a15419d"
)


# 6. Retrieve original inventory

records = (
    client.table("inventory")
    .select("*")
    .eq("relief_centre_id", centre_id)
    .execute()
).data

assert len(records) == 3

contributions = {
    "Food": 2000,
    "Water": 2000,
    "Medical Kits": 10
}

expected_units = {
    "Food": "meals",
    "Water": "litres",
    "Medical Kits": "kits"
}

assert {r["resource_name"] for r in records} == set(
    contributions
)

for record in records:

    assert record["unit"] == expected_units[
        record["resource_name"]
    ]

original_inventory = {
    record["id"]: record["quantity"]
    for record in records
}

print("\nOriginal inventory captured: PASSED")


# 7. Simulate additional NGO resources

changed_records = []

try:

    for record in records:

        resource = record["resource_name"]

        new_quantity = (
            record["quantity"] +
            contributions[resource]
        )

        changed_records.append(record["id"])

        updated = (
            client.table("inventory")
            .update({"quantity": new_quantity})
            .eq("id", record["id"])
            .eq("relief_centre_id", centre_id)
            .eq("quantity", record["quantity"])
            .execute()
        ).data

        assert len(updated) == 1

        assert updated[0]["quantity"] == new_quantity

        print(
            resource,
            "- Additional contribution:",
            contributions[resource]
        )

    print("\nTest inventory updated.")


    # 8. Capture temporary inventory

    temporary_records = (
        client.table("inventory")
        .select("*")
        .eq("relief_centre_id", centre_id)
        .order("id")
        .execute()
    ).data

    assert len(temporary_records) == 3


    # 9. Execute dynamic reallocation

    result = reallocate_disaster_resources(
        client,
        disaster_id,
        previous_result,
        days=1
    )

    print("\nUPDATED ALLOCATION RESULT")
    print(json.dumps(result, indent=4))

    assert result["status"] == (
        "Dynamic Reallocation Completed"
    )

    comparison = result["comparison"]

    updated_plan = result["updated_allocation_plan"]

    assert updated_plan["plan_only"] is True


    # 10. Verify updated inventory

    expected_updated_inventory = {
        "food": 5000,
        "water": 5000,
        "medical": 30
    }

    assert updated_plan["available_inventory"] == (
        expected_updated_inventory
    )

    print("\nUpdated inventory: PASSED")


    # 11. Verify shortage reduction

    for resource, previous_shortage in (
        expected_shortages.items()
    ):

        assert comparison[resource][
            "previous_shortage"
        ] == previous_shortage

        assert comparison[resource][
            "updated_shortage"
        ] == 0

        assert comparison[resource][
            "shortage_reduction"
        ] == previous_shortage

    print("Shortage reduction: PASSED")


    # 12. Verify optimized allocation

    allocations = updated_plan["optimized_allocations"]

    for resource, demand in expected_demand.items():

        allocation = allocations[resource]

        assert allocation["solver_status"] == "Optimal"

        assert allocation["total_allocated"] == demand

        assert sum(
            allocation["allocation"].values()
        ) == demand

        assert sum(
            allocation["unmet_demand"].values()
        ) == 0

        assert allocation["remaining_resources"] == (
            expected_updated_inventory[resource] - demand
        )

    assert allocations["food"]["remaining_resources"] == 1250

    assert allocations["water"]["remaining_resources"] == 1250

    assert allocations["medical"]["remaining_resources"] == 21

    print("Remaining inventory calculation: PASSED")
    print("Dynamic inventory reallocation: PASSED")


    # 13. Verify plan-only inventory preservation

    inventory_after_allocation = (
        client.table("inventory")
        .select("*")
        .eq("relief_centre_id", centre_id)
        .order("id")
        .execute()
    ).data

    assert inventory_after_allocation == temporary_records, (
        "Actual inventory changed during reallocation"
    )

    print("Plan-only inventory preservation: PASSED")


finally:

    # 14. Restore original test inventory

    restoration_errors = []

    for record in records:

        record_id = record["id"]

        if record_id not in changed_records:
            continue

        original_quantity = original_inventory[record_id]

        temporary_quantity = (
            original_quantity +
            contributions[record["resource_name"]]
        )

        try:

            restored = (
                client.table("inventory")
                .update({"quantity": original_quantity})
                .eq("id", record_id)
                .eq("relief_centre_id", centre_id)
                .eq("quantity", temporary_quantity)
                .execute()
            ).data

            if len(restored) != 1:

                current = (
                    client.table("inventory")
                    .select("quantity")
                    .eq("id", record_id)
                    .eq("relief_centre_id", centre_id)
                    .execute()
                ).data

                assert len(current) == 1

                assert current[0]["quantity"] == (
                    original_quantity
                )

        except Exception as error:

            restoration_errors.append(
                (record_id, str(error))
            )

    if restoration_errors:

        raise RuntimeError(
            f"Check inventory restoration: "
            f"{restoration_errors}"
        )

    restored_records = (
        client.table("inventory")
        .select("id, quantity")
        .eq("relief_centre_id", centre_id)
        .execute()
    ).data

    restored_inventory = {
        record["id"]: record["quantity"]
        for record in restored_records
    }

    assert restored_inventory == original_inventory, (
        "Original inventory restoration mismatch"
    )

    print("\nOriginal test inventory restored: PASSED")


# 15. Verify restored allocation baseline

restored_plan = allocate_disaster_resources(
    client,
    disaster_id,
    days=1
)

assert restored_plan["available_inventory"] == {
    "food": 3000,
    "water": 3000,
    "medical": 20
}

for resource, shortage in expected_shortages.items():

    allocation = restored_plan[
        "optimized_allocations"
    ][resource]

    assert allocation["solver_status"] == "Optimal"

    assert sum(
        allocation["unmet_demand"].values()
    ) == shortage

print("Restored allocation baseline: PASSED")

print("\nALL INVENTORY REALLOCATION TESTS PASSED.")
