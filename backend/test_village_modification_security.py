from getpass import getpass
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

# 2. Retrieve existing verified test village

disaster_id = "900d5fb1-3169-4734-9828-b0aed680c621"

response = client.table(
    "affected_villages"
).select("*").eq(
    "disaster_id", disaster_id
).eq(
    "village_name", "TEST Village A"
).single().execute()

village = response.data
village_id = village["id"]

assert village["approved_report_id"] is not None

print("PASS: Verified test village retrieved")

# 3. Protected fields

protected_fields = [
    "affected_population",
    "injured_people",
    "infrastructure_damage",
    "hazard_intensity",
    "severity",
    "approved_report_id",
    "id",
    "disaster_id",
    "created_at"
]

# 4. Test each protected field

for field in protected_fields:

    try:

        client.table(
            "affected_villages"
        ).update({
            field: village[field]
        }).eq(
            "id", village_id
        ).execute()

    except APIError as error:

        if str(error.code) != "42501":
            raise

        print(f"PASS: Direct update blocked - {field}")

    else:

        raise AssertionError(
            f"SECURITY FAILURE: Update allowed for {field}"
        )

# 5. Verify existing village data remains unchanged

updated = client.table(
    "affected_villages"
).select("*").eq(
    "id", village_id
).single().execute().data

for field in protected_fields:

    assert updated[field] == village[field], (
        f"Unexpected change in {field}"
    )





print("PASS: Verified village data unchanged")

print("\n==========================================")
print("VILLAGE MODIFICATION SECURITY TEST PASSED")
print("==========================================")