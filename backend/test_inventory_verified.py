
from database.supabase_client import (
    get_supabase_client,
    get_authenticated_client
)
from getpass import getpass

email = input("Enter Government account email: ")
password = getpass("Enter password: ")

supabase = get_supabase_client()

auth = supabase.auth.sign_in_with_password({
    "email": email,
    "password": password
})

token = auth.session.access_token
user_id = auth.user.id

client = get_authenticated_client(token)

response = (
    client.table("profiles")
    .select("role, status")
    .eq("id", user_id)
    .execute()
)

if not response.data:
    print("User profile not found.")
    raise SystemExit(1)

profile = response.data[0]

role = profile["role"]
status = profile["status"]

print("\nRole:", role)
print("Account status:", status)

if role == "government" and status == "approved":
    print("Government authorization verified.")
else:
    print("Government authorization denied.")
    raise SystemExit(1)
from database.data_service import get_inventory
import json

print("\nSUPABASE INVENTORY RECORDS")
print("-" * 40)

records = get_inventory(client)

print("Total records returned:", len(records))

if not records:
    print("No inventory records returned.")
else:
    for record in records:
        print(json.dumps(record, indent=4))

print("\nInventory retrieval completed.")

