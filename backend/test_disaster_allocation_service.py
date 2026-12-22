from database.supabase_client import get_supabase_client
from database.authorization import require_government

from resource_allocation.disaster_allocation_service import (
    allocate_disaster_resources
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

response = (
    client.table("disasters")
    .select("id")
    .eq("name", "TEST - Ballari Flood")
    .execute()
)

assert len(response.data) == 1

disaster_id = response.data[0]["id"]


# 3. Verify current assessment inputs

raw_villages = (
    client.table("affected_villages")
    .select("*")
    .eq("disaster_id", disaster_id)
    .execute()
).data

assert len(raw_villages) == 2

raw_lookup = {
    village["village_name"]: village
    for village in raw_villages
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

assert set(raw_lookup) == set(expected_inputs)

for name, fields in expected_inputs.items():

    assert raw_lookup[name]["approved_report_id"] is not None

    for field, expected_value in fields.items():

        actual_value = raw_lookup[name][field]

        assert actual_value == expected_value, (
            f"{name}: {field} expected "
            f"{expected_value}, received {actual_value}"
        )

print("\nAssessment input validation: PASSED")


# 4. Capture inventory before allocation

def get_inventory_snapshot():

    records = (
        client.table("inventory")
        .select("*")
        .order("id")
        .execute()
    ).data

    return records


inventory_before = get_inventory_snapshot()


# 5. Execute PuLP optimization

result = allocate_disaster_resources(
    client,
    disaster_id,
    days=1,
    minimum_coverage=0.5
)

print("\nCOMPLETE OPTIMIZATION RESULT")
print(json.dumps(result, indent=4))


# 6. Verify allocation status

assert result["status"] == "Optimization Completed"
assert result["plan_only"] is True

allocations = result["optimized_allocations"]

print("\nOptimization execution: PASSED")


# 7. Expected resource requirements

expected = {
    "food": {
        "demand": 3750,
        "available": 3000,
        "allocated": 3000,
        "shortage": 750
    },
    "water": {
        "demand": 3750,
        "available": 3000,
        "allocated": 3000,
        "shortage": 750
    },
    "medical": {
        "demand": 9,
        "available": 20,
        "allocated": 9,
        "shortage": 0
    }
}

requirement_keys = {
    "food": "food_required_meals",
    "water": "water_required_litres",
    "medical": "medical_kits_required"
}

assert result["available_inventory"] == {
    "food": 3000,
    "water": 3000,
    "medical": 20
}

assert set(allocations) == set(expected)

print("\nAvailable inventory verification: PASSED")


# 8. Verify each resource allocation

for resource, values in expected.items():

    allocation = allocations[resource]

    assert allocation["solver_status"] == "Optimal"

    assert allocation["total_allocated"] == values["allocated"], (
        f"{resource}: unexpected total allocation"
    )

    actual_shortage = sum(
        allocation["unmet_demand"].values()
    )

    assert actual_shortage == values["shortage"], (
        f"{resource}: expected shortage "
        f"{values['shortage']}, received {actual_shortage}"
    )

    assert allocation["remaining_resources"] == (
        values["available"] - values["allocated"]
    )

    assert set(allocation["allocation"]) == set(raw_lookup)

    assert set(allocation["unmet_demand"]) == set(raw_lookup)

    assert sum(
        allocation["allocation"].values()
    ) == allocation["total_allocated"]

    total_demand = 0

    print(f"\n{resource.upper()} OPTIMIZATION")
    print("Solver status:", allocation["solver_status"])

    for village, quantity in allocation["allocation"].items():

        demand = result["village_details"][village][
            "requirements"
        ][requirement_keys[resource]]

        total_demand += demand

        # Verify allocation does not exceed demand

        assert 0 <= quantity <= demand

        # Verify 50% minimum coverage

        assert quantity >= demand * 0.5

        # Verify village shortage consistency

        assert allocation["unmet_demand"][village] == (
            demand - quantity
        )

        print(
            village,
            "- Required:", demand,
            "- Allocated:", quantity,
            "- Shortage:", demand - quantity
        )

    assert total_demand == values["demand"]

    assert total_demand == (
        allocation["total_allocated"] + actual_shortage
    )

    assert allocation["total_allocated"] <= values["available"]

    print("Total demand:", total_demand)
    print("Total allocated:", allocation["total_allocated"])
    print("Total shortage:", actual_shortage)
    print("Remaining stock:", allocation["remaining_resources"])
    print("Allocation constraints: PASSED")


# 9. Verify database identifiers

assert result["village_ids"] == {
    name: village["id"]
    for name, village in raw_lookup.items()
}

print("\nVillage database identifiers: PASSED")


# 10. Verify invalid input rejection

for invalid_coverage in [-0.1, 1.5, None, True]:

    try:
        allocate_disaster_resources(
            client,
            disaster_id,
            minimum_coverage=invalid_coverage
        )

    except ValueError:
        print(f"Invalid coverage ({invalid_coverage}): PASSED")

    else:
        raise AssertionError(
            f"Invalid coverage accepted: {invalid_coverage}"
        )


# 11. Verify actual inventory preservation

inventory_after = get_inventory_snapshot()

assert inventory_before == inventory_after, (
    "Database inventory changed during allocation testing"
)

print("\nActual inventory preservation: PASSED")
print("Plan-only allocation verification: PASSED")


print("\nALL DISASTER ALLOCATION TESTS PASSED.")