from getpass import getpass
from math import ceil
import json

from database.supabase_client import get_supabase_client
from database.authorization import require_government

from database.ground_report_service import (
    create_ground_report,
    verify_ground_report
)

from resource_allocation.disaster_allocation_service import (
    allocate_disaster_resources
)

from resource_allocation.disaster_reallocation_service import (
    reallocate_disaster_resources
)


# 1. Government authentication

email = input("Government email: ").strip()
password = getpass("Government password: ")

supabase = get_supabase_client()

auth = supabase.auth.sign_in_with_password({
    "email": email,
    "password": password
})

client = require_government(
    auth.session.access_token
)

print("\nPASS: Government authorization")


# 2. Retrieve test disaster

disasters = (
    client.table("disasters")
    .select("id,name,status")
    .eq("name", "TEST - Ballari Flood")
    .execute()
).data

assert len(disasters) == 1

disaster = disasters[0]

assert disaster["status"] == "active"

disaster_id = disaster["id"]

print("PASS: Active test disaster retrieved")


# 3. Retrieve test villages

villages = (
    client.table("affected_villages")
    .select("*")
    .eq("disaster_id", disaster_id)
    .execute()
).data

assert len(villages) == 2

assert {v["village_name"] for v in villages} == {
    "TEST Village A",
    "TEST Village B"
}

village = next(
    v for v in villages
    if v["village_name"] == "TEST Village A"
)

village_id = village["id"]

assert village["approved_report_id"] is not None

assert village["population"] is not None

assert village["population"] >= 1000

print("PASS: Verified test village retrieved")


# 4. Preserve original assessment

assessment_fields = [
    "affected_population",
    "injured_people",
    "infrastructure_damage",
    "hazard_intensity"
]

original_data = {
    field: village[field]
    for field in assessment_fields
}

assert all(
    value is not None
    for value in original_data.values()
)

original_version = village["row_version"]

original_report_id = village["approved_report_id"]

original_severity = village["severity"]

print("\nOriginal assessment:")
print(json.dumps(original_data, indent=4))

print("Original row version:", original_version)


# 5. Helper functions

def get_current_village():

    return (
        client.table("affected_villages")
        .select("*")
        .eq("id", village_id)
        .single()
        .execute()
    ).data


def get_inventory_snapshot():

    return (
        client.table("inventory")
        .select("*")
        .order("id")
        .execute()
    ).data


def calculate_total_requirements(records):

    return {
        "food": sum(
            v["affected_population"] * 3
            for v in records
        ),
        "water": sum(
            v["affected_population"] * 3
            for v in records
        ),
        "medical": sum(
            ceil(v["injured_people"] / 10)
            for v in records
        )
    }


def submit_report(data, description):

    report = create_ground_report(
        client=client,
        disaster_id=disaster_id,
        village_id=village_id,
        **data,
        description=description
    )

    assert report["status"] == "pending"

    return report


def approve_report(report_id, notes):

    result = verify_ground_report(
        client=client,
        report_id=report_id,
        decision="approved",
        notes=notes
    )

    assert result["status"] == "success"

    assert result["decision"] == "approved"

    assert result["village_updated"] is True

    return result


# 6. Preserve inventory

inventory_before = get_inventory_snapshot()


# 7. Generate initial allocation

previous_result = allocate_disaster_resources(
    client,
    disaster_id,
    days=1,
    minimum_coverage=0.5
)

assert previous_result["plan_only"] is True

assert previous_result["available_inventory"] == {
    "food": 3000,
    "water": 3000,
    "medical": 20
}

available_inventory = previous_result[
    "available_inventory"
]

previous_requirements = calculate_total_requirements(
    villages
)

print("\nPASS: Initial allocation generated")

print("\nPrevious resource requirements:")

print(json.dumps(
    previous_requirements,
    indent=4
))


# 8. Prepare simulated worsening conditions

updated_data = {
    "affected_population": 1000,
    "injured_people": 90,
    "infrastructure_damage": 9,
    "hazard_intensity": 10
}

assert updated_data["affected_population"] > (
    original_data["affected_population"]
)

assert updated_data["injured_people"] >= (
    original_data["injured_people"]
)

assert updated_data["infrastructure_damage"] >= (
    original_data["infrastructure_damage"]
)

assert updated_data["hazard_intensity"] >= (
    original_data["hazard_intensity"]
)

worsening_report_id = None


try:

    # 9. Submit worsening ground report

    assert get_current_village() == village

    report = submit_report(
        updated_data,
        "TEST - Simulated worsening disaster conditions"
    )

    worsening_report_id = report["id"]

    print("\nPASS: Worsening ground report submitted")

    # Pending reports must not modify village data

    pending_village = get_current_village()

    assert pending_village == village

    assert pending_village["row_version"] == (
        original_version
    )

    print("PASS: Pending report isolation")


    # 10. Approve worsening ground report

    approve_report(
        worsening_report_id,
        "TEST - Dynamic reallocation verification"
    )

    updated_village = get_current_village()

    assert updated_village["approved_report_id"] == (
        worsening_report_id
    )

    assert updated_village["row_version"] == (
        original_version + 1
    )

    for field, value in updated_data.items():

        assert updated_village[field] == value

    assert updated_village["severity"] == "critical"

    print("PASS: Secure ground report approval")
    print("PASS: Automatic severity assessment")
    print("PASS: Row version increment")


    # 11. Calculate updated requirements

    updated_villages = [
        updated_village
        if v["id"] == village_id
        else v
        for v in villages
    ]

    updated_requirements = (
        calculate_total_requirements(
            updated_villages
        )
    )

    print("\nUpdated resource requirements:")

    print(json.dumps(
        updated_requirements,
        indent=4
    ))


    # 12. Execute dynamic reallocation

    result = reallocate_disaster_resources(
        client,
        disaster_id,
        previous_result,
        days=1,
        minimum_coverage=0.5
    )

    assert result["status"] == (
        "Dynamic Reallocation Completed"
    )

    assert result["plan_only"] is True

    comparison = result["comparison"]

    print("\nDYNAMIC REALLOCATION COMPARISON")

    print(json.dumps(
        comparison,
        indent=4
    ))


    # 13. Verify shortages and allocation totals

    for resource in ["food", "water", "medical"]:

        inventory = available_inventory[resource]

        expected_previous_shortage = max(
            previous_requirements[resource] - inventory,
            0
        )

        expected_updated_shortage = max(
            updated_requirements[resource] - inventory,
            0
        )

        expected_updated_allocation = min(
            updated_requirements[resource],
            inventory
        )

        assert comparison[resource][
            "previous_shortage"
        ] == expected_previous_shortage

        assert comparison[resource][
            "updated_shortage"
        ] == expected_updated_shortage

        assert comparison[resource][
            "updated_total_allocated"
        ] == expected_updated_allocation

        print(
            f"PASS: {resource} allocation and shortage"
        )


    # 14. Verify optimization constraints

    updated_plan = result[
        "updated_allocation_plan"
    ]

    for resource in ["food", "water", "medical"]:

        allocation = updated_plan[
            "optimized_allocations"
        ][resource]

        assert allocation["solver_status"] == (
            "Optimal"
        )

        assert allocation["total_allocated"] <= (
            available_inventory[resource]
        )

        assert allocation["remaining_resources"] >= 0

    print("PASS: Optimization constraints")


    # 15. Verify inventory was not deducted

    assert get_inventory_snapshot() == inventory_before

    print("PASS: Inventory remains unchanged")

    print("PASS: Dynamic reallocation successful")


finally:

    # 16. Restore original assessment securely

    current = get_current_village()

    if (
        worsening_report_id is not None
        and current["approved_report_id"]
        == worsening_report_id
    ):

        assert current["row_version"] == (
            original_version + 1
        ), "Unexpected concurrent village modification"

        for field, value in updated_data.items():

            assert current[field] == value

        restoration_report = submit_report(
            original_data,
            "TEST - Restore original assessment values"
        )

        restoration_report_id = restoration_report["id"]

        assert get_current_village() == current

        approve_report(
            restoration_report_id,
            "TEST - Original assessment restoration"
        )

        restored = get_current_village()

        for field, value in original_data.items():

            assert restored[field] == value

        assert restored["severity"] == original_severity

        assert restored["approved_report_id"] == (
            restoration_report_id
        )

        assert restored["row_version"] == (
            original_version + 2
        )

        print("\nPASS: Original assessment restored")
        print("PASS: Original severity restored")
        print("PASS: Restoration report verified")
        print("PASS: Final row version verified")

    elif (
        current["approved_report_id"] == original_report_id
        and current["row_version"] == original_version
    ):

        print("\nOriginal village assessment unchanged.")

    else:

        raise RuntimeError(
            "Unexpected village modification. "
            "Automatic restoration stopped."
        )

    assert get_inventory_snapshot() == inventory_before

    print("PASS: Original inventory preserved")


# 17. Verify allocation eligibility after restoration

restored_plan = allocate_disaster_resources(
    client,
    disaster_id,
    days=1,
    minimum_coverage=0.5
)

assert restored_plan["available_inventory"] == (
    available_inventory
)

assert restored_plan["village_details"] == (
    previous_result["village_details"]
)

print("PASS: Original allocation requirements restored")

print("\n==========================================")
print("ALL DYNAMIC REALLOCATION TESTS PASSED.")
print("==========================================")