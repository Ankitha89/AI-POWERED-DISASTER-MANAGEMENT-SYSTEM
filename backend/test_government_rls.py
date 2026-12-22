from getpass import getpass
from uuid import uuid4
from database.supabase_client import get_supabase_client
from database.authorization import require_government

email = input("Enter Government email: ").strip()
password = getpass("Enter password: ")

supabase = get_supabase_client()

auth = supabase.auth.sign_in_with_password({
    "email": email,
    "password": password
})

client = require_government(auth.session.access_token)

print("\nGovernment authorization: PASSED")

disaster_id = str(uuid4())
test_name = f"TEST RLS - {disaster_id[:8]}"

try:
    # INSERT
    client.table("disasters").insert({
        "id": disaster_id,
        "name": test_name,
        "disaster_type": "Flood",
        "description": "Temporary RLS permission test",
        "severity": "low",
        "location": "Ballari",
        "status": "active",
        "created_by": auth.user.id
    }).execute()

    # SELECT
    records = client.table("disasters").select("*").eq(
        "id", disaster_id
    ).execute().data

    assert len(records) == 1
    print("INSERT permission: PASSED")
    print("SELECT permission: PASSED")

    # UPDATE
    client.table("disasters").update({
        "severity": "high"
    }).eq("id", disaster_id).execute()

    records = client.table("disasters").select("*").eq(
        "id", disaster_id
    ).execute().data

    assert len(records) == 1
    assert records[0]["severity"] == "high"

    print("UPDATE permission: PASSED")

    # DELETE
    client.table("disasters").delete().eq(
        "id", disaster_id
    ).execute()

    records = client.table("disasters").select("*").eq(
        "id", disaster_id
    ).execute().data

    assert len(records) == 0

    print("DELETE permission: PASSED")
    print("Temporary record cleanup: PASSED")

    print("\nALL GOVERNMENT CRUD TESTS PASSED.")

finally:
    # Cleanup if any test fails
    try:
        client.table("disasters").delete().eq(
            "id", disaster_id
        ).execute()
    except Exception:
        print("Cleanup failed. Check test ID:", disaster_id)