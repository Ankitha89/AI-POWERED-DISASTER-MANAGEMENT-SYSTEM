from database.supabase_client import get_supabase_client
from database.authorization import require_government

from resource_calculation.disaster_resource_service import (
    calculate_disaster_resources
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


# 3. Verify existing assessment inputs

raw_villages = (
    client.table("affected_villages")
    .select(
        "village_name, affected_population, "
        "injured_people, approved_report_id"
    )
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
        "injured_people": 70
    },
    "TEST Village B": {
        "affected_population": 400,
        "injured_people": 20
    }
}

assert set(raw_lookup) == set(expected_inputs)

for name, expected_fields in expected_inputs.items():

    assert raw_lookup[name]["approved_report_id"] is not None

    for field, expected_value in expected_fields.items():

        actual_value = raw_lookup[name][field]

        assert actual_value == expected_value, (
            f"{name}: {field} expected "
            f"{expected_value}, received {actual_value}"
        )

print("\nTest assessment inputs: PASSED")


# 4. Calculate resource requirements

result = calculate_disaster_resources(
    client,
    disaster_id,
    days=1
)

print("\nCOMPLETE RESOURCE ANALYSIS")
print(json.dumps(result, indent=4))


# 5. Verify individual village requirements

villages = {
    v["location"]: v
    for v in result["village_requirements"]
}

assert len(villages) == 2

village_a = villages["TEST Village A"]
village_b = villages["TEST Village B"]

assert village_a["food_required_meals"] == 2550
assert village_a["water_required_litres"] == 2550
assert village_a["medical_kits_required"] == 7

assert village_b["food_required_meals"] == 1200
assert village_b["water_required_litres"] == 1200
assert village_b["medical_kits_required"] == 2

print("\nIndividual village requirements: PASSED")


# 6. Verify population and injuries

assert result["total_affected_population"] == 1250
assert result["total_injured_people"] == 90

print("Population and injury verification: PASSED")


# 7. Verify total requirements

assert result["total_requirements"] == {
    "food": 3750,
    "water": 3750,
    "medical": 9
}, f"Unexpected requirements: {result['total_requirements']}"

print("Total resource requirements: PASSED")


# 8. Verify available inventory

assert result["available_inventory"] == {
    "food": 3000,
    "water": 3000,
    "medical": 20
}

print("Available inventory: PASSED")


# 9. Verify shortages

assert result["shortages"] == {
    "food": 750,
    "water": 750,
    "medical": 0
}

print("Resource shortage calculation: PASSED")


# 10. Verify surplus

assert result["surplus"] == {
    "food": 0,
    "water": 0,
    "medical": 11
}

print("Resource surplus calculation: PASSED")


# 11. Verify two-day requirements

two_day_result = calculate_disaster_resources(
    client,
    disaster_id,
    days=2
)

assert two_day_result["total_requirements"] == {
    "food": 7500,
    "water": 7500,
    "medical": 9
}

print("Two-day resource calculation: PASSED")


# 12. Verify invalid days rejection

for invalid_days in [0, -1, 1.5, None, True]:

    try:
        calculate_disaster_resources(
            client,
            disaster_id,
            days=invalid_days
        )

    except ValueError:
        print(f"Invalid days ({invalid_days}): PASSED")

    else:
        raise AssertionError(
            f"Invalid days accepted: {invalid_days}"
        )


print("\nALL DISASTER RESOURCE SERVICE TESTS PASSED.")