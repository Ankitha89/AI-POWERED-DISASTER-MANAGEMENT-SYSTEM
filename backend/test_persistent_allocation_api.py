from getpass import getpass
from uuid import uuid4

from app import app

from database.supabase_client import get_supabase_client
from database.authorization import require_government


# Government authentication

email = input("Enter Government email: ").strip()
password = getpass("Enter password: ")

supabase = get_supabase_client()

auth = supabase.auth.sign_in_with_password({
    "email": email,
    "password": password
})

token = auth.session.access_token

client = require_government(token)

print("\nGovernment authorization: PASSED")


# Retrieve existing test disaster

disasters = client.table("disasters").select(
    "id, name"
).eq(
    "name", "TEST - Ballari Flood"
).execute().data

assert len(disasters) == 1

disaster_id = disasters[0]["id"]

print("Disaster retrieval: PASSED")


# Configure API test client

test_client = app.test_client()

headers = {
    "Authorization": f"Bearer {token}"
}

base_url = f"/api/disasters/{disaster_id}"


# TEST 1: Missing authentication

response = test_client.post(
    f"{base_url}/allocate",
    json={"days": 1}
)

assert response.status_code == 401

print("Missing authentication: PASSED")


# TEST 2: Invalid authentication

response = test_client.post(
    f"{base_url}/allocate",
    headers={
        "Authorization": "Bearer invalid_token"
    },
    json={"days": 1}
)

assert response.status_code == 401

print("Invalid authentication: PASSED")


# TEST 3: Initial allocation

response = test_client.post(
    f"{base_url}/allocate",
    headers=headers,
    json={
        "days": 1,
        "minimum_coverage": 0.5
    }
)

assert response.status_code == 200, response.get_json()

initial = response.get_json()

assert initial["saved_to_database"] is True
assert initial["plan_type"] == "initial"
assert initial["plan_only"] is True

initial_plan_id = initial["plan_id"]

print("Initial allocation API: PASSED")
print("Initial plan ID:", initial_plan_id)


# TEST 4: Retrieve individual allocation plan

response = test_client.get(
    f"/api/allocation-plans/{initial_plan_id}",
    headers=headers
)

assert response.status_code == 200

stored_plan = response.get_json()["data"]

assert stored_plan["id"] == initial_plan_id
assert stored_plan["disaster_id"] == disaster_id
assert stored_plan["created_by"] == auth.user.id

print("Individual plan retrieval: PASSED")


# TEST 5: Dynamic reallocation

response = test_client.post(
    f"{base_url}/reallocate",
    headers=headers,
    json={
        "previous_plan_id": initial_plan_id
    }
)

assert response.status_code == 200, response.get_json()

updated = response.get_json()

assert updated["saved_to_database"] is True
assert updated["plan_type"] == "reallocation"
assert updated["previous_plan_id"] == initial_plan_id
assert updated["plan_only"] is True

updated_plan_id = updated["plan_id"]

assert updated_plan_id != initial_plan_id

print("Dynamic reallocation API: PASSED")
print("Updated plan ID:", updated_plan_id)


# TEST 6: Allocation comparison

assert "comparison" in updated
assert "updated_allocation_plan" in updated

for resource in ["food", "water", "medical"]:

    assert resource in updated["comparison"]

    allocation = updated[
        "updated_allocation_plan"
    ]["optimized_allocations"][resource]

    assert allocation["solver_status"] == "Optimal"

print("Allocation comparison: PASSED")


# TEST 7: Allocation history

response = test_client.get(
    f"{base_url}/allocation-history",
    headers=headers
)

assert response.status_code == 200

history = response.get_json()["allocation_history"]

plan_ids = [plan["id"] for plan in history]

assert initial_plan_id in plan_ids
assert updated_plan_id in plan_ids

print("Allocation history API: PASSED")


# TEST 8: Previous plan relationship

response = test_client.get(
    f"/api/allocation-plans/{updated_plan_id}",
    headers=headers
)

assert response.status_code == 200

saved_updated_plan = response.get_json()["data"]

assert saved_updated_plan["previous_plan_id"] == initial_plan_id
assert saved_updated_plan["disaster_id"] == disaster_id

print("Previous plan relationship: PASSED")


# TEST 9: Invalid previous plan

response = test_client.post(
    f"{base_url}/reallocate",
    headers=headers,
    json={
        "previous_plan_id": str(uuid4())
    }
)

assert response.status_code == 400

print("Invalid previous plan rejection: PASSED")


# TEST 10: Invalid minimum coverage

response = test_client.post(
    f"{base_url}/allocate",
    headers=headers,
    json={
        "days": 1,
        "minimum_coverage": 1.5
    }
)

assert response.status_code == 400

print("Invalid coverage rejection: PASSED")


print("\nALL PERSISTENT ALLOCATION API TESTS PASSED.")