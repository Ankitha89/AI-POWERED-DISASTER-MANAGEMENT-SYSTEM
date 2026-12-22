from getpass import getpass

from app import app

from database.supabase_client import get_supabase_client
from database.authorization import require_government
from database.allocation_storage import (
    get_allocation_plan,
    get_allocation_history
)


# 1. Government authentication

email = input("Government email: ").strip()
password = getpass("Password: ")

supabase = get_supabase_client()

auth = supabase.auth.sign_in_with_password({
    "email": email,
    "password": password
})

token = auth.session.access_token

client = require_government(token)

headers = {
    "Authorization": f"Bearer {token}"
}

api = app.test_client()

print("Government authentication: PASSED")


# 2. Test disaster

disaster_id = "900d5fb1-3169-4734-9828-b0aed680c621"

base_url = f"/api/disasters/{disaster_id}"


# TEST 1: Verified AI data retrieval

response = api.get(
    f"{base_url}/ai-data",
    headers=headers
)

assert response.status_code == 200, response.get_json()

data = response.get_json()["data"]

verification = data["ground_report_verification"]

assert verification["verified_count"] == 2
assert verification["blocked_count"] == 0
assert verification["allocation_allowed"] is True

assert data["inventory"] == {
    "food": 3000,
    "water": 3000,
    "medical": 20
}

print("Verified AI data retrieval: PASSED")


# Store inventory before allocation

inventory_before = data["inventory"].copy()


# TEST 2: Resource requirement calculation

response = api.post(
    f"{base_url}/requirements",
    json={"days": 1},
    headers=headers
)

assert response.status_code == 200, response.get_json()

requirements = response.get_json()

print("Resource requirements:")
print(requirements["total_requirements"])

print("Resource requirement API: PASSED")


# TEST 3: Initial optimized allocation

response = api.post(
    f"{base_url}/allocate",
    json={
        "days": 1,
        "minimum_coverage": 0.5
    },
    headers=headers
)

assert response.status_code == 200, response.get_json()

result = response.get_json()

assert result["saved_to_database"] is True
assert result["plan_only"] is True
assert result["plan_type"] == "initial"

plan_id = result["plan_id"]

allocations = result["optimized_allocations"]

expected_requirements = {
    "food": 3750,
    "water": 3750,
    "medical": 9
}

expected_allocations = {
    "food": 3000,
    "water": 3000,
    "medical": 9
}

expected_shortages = {
    "food": 750,
    "water": 750,
    "medical": 0
}

for resource in ["food", "water", "medical"]:

    allocation = allocations[resource]

    assert allocation["solver_status"] == "Optimal"

    total_allocated = allocation["total_allocated"]

    total_shortage = sum(
        allocation["unmet_demand"].values()
    )

    assert total_allocated == expected_allocations[resource]

    assert total_shortage == expected_shortages[resource]

    assert (
        total_allocated + total_shortage
        == expected_requirements[resource]
    )

    assert total_allocated <= inventory_before[resource]

    print(
        resource,
        "| Allocated:", total_allocated,
        "| Shortage:", total_shortage
    )

print("Verified resource allocation: PASSED")


# TEST 4: Persistent allocation storage

saved_plan = get_allocation_plan(
    client,
    plan_id
)

assert saved_plan["disaster_id"] == disaster_id
assert saved_plan["plan_type"] == "initial"
assert saved_plan["previous_plan_id"] is None

assert (
    saved_plan["allocation_result"]["optimized_allocations"]
    == allocations
)

print("Allocation plan storage: PASSED")


# TEST 5: Dynamic reallocation

response = api.post(
    f"{base_url}/reallocate",
    json={
        "previous_plan_id": plan_id,
        "minimum_coverage": 0.5
    },
    headers=headers
)

assert response.status_code == 200, response.get_json()

reallocation = response.get_json()

assert reallocation["saved_to_database"] is True
assert reallocation["plan_type"] == "reallocation"
assert reallocation["previous_plan_id"] == plan_id

new_plan_id = reallocation["plan_id"]

updated_plan = reallocation["updated_allocation_plan"]

for resource in ["food", "water", "medical"]:

    allocation = updated_plan[
        "optimized_allocations"
    ][resource]

    assert allocation["solver_status"] == "Optimal"

    assert (
        allocation["total_allocated"]
        == expected_allocations[resource]
    )

    assert (
        sum(allocation["unmet_demand"].values())
        == expected_shortages[resource]
    )

print("Verified dynamic reallocation: PASSED")


# TEST 6: Allocation history

history = get_allocation_history(
    client,
    disaster_id
)

history_ids = {
    plan["id"] for plan in history
}

assert plan_id in history_ids
assert new_plan_id in history_ids

saved_reallocation = get_allocation_plan(
    client,
    new_plan_id
)

assert saved_reallocation["previous_plan_id"] == plan_id

print("Allocation history and linkage: PASSED")


# TEST 7: Inventory must remain unchanged

response = api.get(
    f"{base_url}/ai-data",
    headers=headers
)

assert response.status_code == 200

inventory_after = response.get_json()["data"]["inventory"]

assert inventory_before == inventory_after

print("Inventory protection: PASSED")


print("\nALL VERIFIED ALLOCATION TESTS PASSED.")