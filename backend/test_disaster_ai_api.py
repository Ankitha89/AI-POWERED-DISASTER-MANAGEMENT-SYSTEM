from app import app
from database.supabase_client import get_supabase_client
from database.authorization import require_government
from getpass import getpass


# 1. Government authentication

email = input("Enter Government account email: ").strip()
password = getpass("Enter password: ")

supabase = get_supabase_client()

auth = supabase.auth.sign_in_with_password({
    "email": email,
    "password": password
})

token = auth.session.access_token

client = require_government(token)

print("\nGovernment authorization verified.")


# 2. Retrieve test disaster

records = (
    client.table("disasters")
    .select("id")
    .eq("name", "TEST - Ballari Flood")
    .execute()
).data

assert len(records) == 1

disaster_id = records[0]["id"]

base_url = f"/api/disasters/{disaster_id}"

headers = {
    "Authorization": f"Bearer {token}"
}

api = app.test_client()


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


# 4. Capture original inventory

def get_inventory_snapshot():

    return (
        client.table("inventory")
        .select("*")
        .order("id")
        .execute()
    ).data


inventory_before = get_inventory_snapshot()


# 5. Verify authentication rejection

endpoints = [
    ("GET", "/ai-data"),
    ("POST", "/requirements"),
    ("POST", "/allocate")
]

for method, endpoint in endpoints:

    response = api.open(
        base_url + endpoint,
        method=method
    )

    assert response.status_code == 401

    response = api.open(
        base_url + endpoint,
        method=method,
        headers={
            "Authorization": "Bearer invalid_token"
        }
    )

    assert response.status_code == 401

    print(
        endpoint,
        "Authentication rejection: PASSED"
    )


# 6. Test Disaster AI data API

response = api.get(
    base_url + "/ai-data",
    headers=headers
)

assert response.status_code == 200, response.get_json()

data = response.get_json()

assert data["status"] == "success"

assert len(data["data"]["villages"]) == 2

mapped_villages = {
    village["location"]: village
    for village in data["data"]["villages"]
}

assert mapped_villages["TEST Village A"][
    "severity"
] == "Critical"

assert mapped_villages["TEST Village B"][
    "severity"
] == "Moderate"

assert abs(
    mapped_villages["TEST Village A"][
        "severity_score"
    ] - 8.12
) < 0.001

assert abs(
    mapped_villages["TEST Village B"][
        "severity_score"
    ] - 3.95
) < 0.001

print("\nDisaster AI data API: PASSED")
print("AI severity verification: PASSED")


# 7. Test resource requirements API

response = api.post(
    base_url + "/requirements",
    headers=headers,
    json={"days": 1}
)

assert response.status_code == 200, response.get_json()

data = response.get_json()

assert data["status"] == "success"

totals = data["total_requirements"]

assert totals["food_required_meals"] == 3750

assert totals["water_required_litres"] == 3750

assert totals["medical_kits_required"] == 9

print("\nResource requirements API: PASSED")

print(
    "Food required:",
    totals["food_required_meals"]
)

print(
    "Water required:",
    totals["water_required_litres"]
)

print(
    "Medical kits required:",
    totals["medical_kits_required"]
)


# 8. Test optimized allocation API

response = api.post(
    base_url + "/allocate",
    headers=headers,
    json={
        "days": 1,
        "minimum_coverage": 0.5
    }
)

assert response.status_code == 200, response.get_json()

result = response.get_json()

assert result["status"] == "Optimization Completed"

assert result["plan_only"] is True

assert result["disaster_id"] == disaster_id

assert result["available_inventory"] == {
    "food": 3000,
    "water": 3000,
    "medical": 20
}

allocations = result["optimized_allocations"]

expected = {
    "food": {
        "allocated": 3000,
        "shortage": 750,
        "remaining": 0
    },
    "water": {
        "allocated": 3000,
        "shortage": 750,
        "remaining": 0
    },
    "medical": {
        "allocated": 9,
        "shortage": 0,
        "remaining": 11
    }
}

assert set(allocations) == set(expected)

for resource, values in expected.items():

    allocation = allocations[resource]

    assert allocation["solver_status"] == "Optimal"

    assert allocation["total_allocated"] == (
        values["allocated"]
    )

    assert sum(
        allocation["unmet_demand"].values()
    ) == values["shortage"]

    assert allocation["remaining_resources"] == (
        values["remaining"]
    )

    print(
        resource,
        "- Allocated:", values["allocated"],
        "- Shortage:", values["shortage"]
    )

print("\nOptimized allocation API: PASSED")


# 9. Verify persistent allocation storage

assert result["saved_to_database"] is True

assert result["plan_type"] == "initial"

assert result["plan_id"]

assert result["created_at"]

plan_id = result["plan_id"]

stored_plans = (
    client.table("allocation_plans")
    .select("*")
    .eq("id", plan_id)
    .execute()
).data

assert len(stored_plans) == 1

stored_plan = stored_plans[0]

assert stored_plan["disaster_id"] == disaster_id

assert stored_plan["plan_type"] == "initial"

assert stored_plan["previous_plan_id"] is None

assert stored_plan["days"] == 1

assert stored_plan["minimum_coverage"] == 0.5

assert stored_plan["created_by"] == auth.user.id

assert stored_plan["allocation_result"][
    "plan_only"
] is True

assert stored_plan["allocation_result"][
    "optimized_allocations"
] == allocations

print("\nPersistent allocation storage: PASSED")
print("Allocation actor verification: PASSED")
print("Saved allocation plan ID:", plan_id)


# 10. Test invalid planning duration

for endpoint in ["/requirements", "/allocate"]:

    for invalid_days in [0, -1, None, True]:

        response = api.post(
            base_url + endpoint,
            headers=headers,
            json={"days": invalid_days}
        )

        assert response.status_code == 400, (
            f"{endpoint}: invalid days "
            f"{invalid_days} returned "
            f"{response.status_code}"
        )

print("\nInvalid planning duration rejection: PASSED")


# 11. Test invalid minimum coverage

for coverage in [-0.1, 1.5, None, True]:

    response = api.post(
        base_url + "/allocate",
        headers=headers,
        json={
            "days": 1,
            "minimum_coverage": coverage
        }
    )

    assert response.status_code == 400, (
        f"Invalid coverage {coverage} returned "
        f"{response.status_code}"
    )

print("Invalid minimum coverage rejection: PASSED")


# 12. Verify actual inventory preservation

inventory_after = get_inventory_snapshot()

assert inventory_before == inventory_after, (
    "Actual inventory changed during API testing"
)

print("\nActual inventory preservation: PASSED")
print("Plan-only allocation verification: PASSED")


print("\nALL DISASTER AI API TESTS PASSED.")