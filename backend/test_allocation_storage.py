from getpass import getpass

from database.supabase_client import get_supabase_client
from database.authorization import require_government

from database.allocation_storage import (
    save_allocation_plan,
    get_allocation_plan,
    get_allocation_history
)

from resource_allocation.disaster_allocation_service import (
    allocate_disaster_resources
)

# Government authentication

email = input("Enter Government email: ").strip()
password = getpass("Enter password: ")

supabase = get_supabase_client()

auth = supabase.auth.sign_in_with_password({
    "email": email,
    "password": password
})

client = require_government(auth.session.access_token)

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

# Generate allocation plan

result = allocate_disaster_resources(
    client=client,
    disaster_id=disaster_id,
    days=1,
    minimum_coverage=0.5
)

assert result["plan_only"] is True

print("Resource optimization: PASSED")

# Save allocation plan

saved_plan = save_allocation_plan(
    client=client,
    disaster_id=disaster_id,
    allocation_result=result,
    days=1,
    minimum_coverage=0.5
)

plan_id = saved_plan["id"]

print("Allocation storage: PASSED")
print("Saved plan ID:", plan_id)

# Retrieve saved allocation plan

retrieved_plan = get_allocation_plan(
    client, plan_id
)

assert retrieved_plan["id"] == plan_id
assert retrieved_plan["disaster_id"] == disaster_id
assert retrieved_plan["plan_type"] == "initial"
assert retrieved_plan["previous_plan_id"] is None
assert retrieved_plan["created_by"] == auth.user.id
assert retrieved_plan["allocation_result"] == result

print("Saved plan retrieval: PASSED")
print("Stored result verification: PASSED")

# Retrieve allocation history

history = get_allocation_history(
    client, disaster_id
)

assert any(
    plan["id"] == plan_id
    for plan in history
)

print("Allocation history retrieval: PASSED")
print("Total saved plans:", len(history))

print("\nALL ALLOCATION STORAGE TESTS PASSED.")