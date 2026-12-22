from getpass import getpass
from uuid import uuid4
from postgrest.exceptions import APIError

from database.supabase_client import (
    get_supabase_client,
    get_authenticated_client
)

email = input("Government email: ")
password = getpass("Government password: ")

supabase = get_supabase_client()

session = supabase.auth.sign_in_with_password({
    "email": email,
    "password": password
}).session

client = get_authenticated_client(
    session.access_token
)

# 1. Verify Government authorization

approved = client.rpc(
    "is_approved_government"
).execute().data

assert approved is True

print("\nPASS: Government authentication")

# 2. Retrieve existing test allocation

disaster_id = "900d5fb1-3169-4734-9828-b0aed680c621"

response = client.table(
    "allocation_plans"
).select(
    "*"
).eq(
    "disaster_id", disaster_id
).limit(1).execute()

assert response.data, "No test allocation plan found"

existing_plan = response.data[0]

print("PASS: Government allocation read access")

# 3. Prepare direct insertion attempt

test_id = str(uuid4())

record = {
    "id": test_id,
    "disaster_id": disaster_id,
    "previous_plan_id": None,
    "plan_type": "initial",
    "days": existing_plan["days"],
    "minimum_coverage": existing_plan["minimum_coverage"],
    "allocation_result": existing_plan["allocation_result"],
    "created_by": str(session.user.id)
}

# 4. Attempt direct insertion

try:

    client.table(
        "allocation_plans"
    ).insert(record).execute()

except APIError as error:

    if str(error.code) != "42501":
        raise

    print("PASS: Direct allocation insertion rejected")
    print("Database error code:", error.code)

else:

    raise AssertionError(
        f"SECURITY FAILURE: Direct insertion allowed. "
        f"Test record ID: {test_id}"
    )

# 5. Verify that no record was inserted

verification = client.table(
    "allocation_plans"
).select(
    "id"
).eq(
    "id", test_id
).execute()

assert not verification.data

print("PASS: Unauthorized record was not created")

print("\n==========================================")
print("DIRECT ALLOCATION SECURITY TEST PASSED")
print("==========================================")