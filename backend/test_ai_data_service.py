
from database.supabase_client import get_supabase_client
from database.authorization import require_government
from database.ai_data_service import get_disaster_ai_data
from getpass import getpass
import json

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

response = (
    client.table("disasters")
    .select("id")
    .eq("name", "TEST - Ballari Flood")
    .execute()
)

assert len(response.data) == 1

disaster_id = response.data[0]["id"]

result = get_disaster_ai_data(
    client,
    disaster_id
)

print("\nDISASTER AI DATA")
print(json.dumps(result, indent=4))

assert len(result["villages"]) == 2
assert len(result["relief_centres"]) == 2
assert len(result["roads"]) == 4

assert result["inventory"] == {
    "food": 3000,
    "water": 3000,
    "medical": 20
}

print("\nDisaster retrieval: PASSED")
print("Village mapping: PASSED")
print("Relief centre retrieval: PASSED")
print("Road retrieval: PASSED")
print("Inventory mapping: PASSED")

print("\nAI DATA SERVICE TEST PASSED.")
