
from database.supabase_client import (
    get_supabase_client,
    get_authenticated_client
)
from database.data_service import get_inventory
from getpass import getpass
import json

email = input("Enter Government account email: ")
password = getpass("Enter password: ")

supabase = get_supabase_client()

auth = supabase.auth.sign_in_with_password({
    "email": email,
    "password": password
})

token = auth.session.access_token

client = get_authenticated_client(token)

records = get_inventory(client)

print("\nSUPABASE INVENTORY RECORDS")
print("-" * 40)

print("Total records returned:", len(records))

if not records:
    print("No inventory records returned.")
else:
    for record in records:
        print(json.dumps(record, indent=4))

print("\nInventory retrieval completed.")
