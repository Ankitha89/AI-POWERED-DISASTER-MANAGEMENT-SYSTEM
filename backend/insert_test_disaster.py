
from database.supabase_client import get_supabase_client
from database.authorization import require_government
from getpass import getpass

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

disaster = {
    "name": "TEST - Ballari Flood",
    "disaster_type": "flood",
    "description": "Fictional flood scenario for AI integration testing.",
    "location": "Ballari",
    "severity": "critical",
    "status": "active",
    "created_by": auth.user.id
}

existing = (
    client.table("disasters")
    .select("*")
    .eq("name", disaster["name"])
    .execute()
)

if not existing.data:

    client.table("disasters").insert(disaster).execute()

    print("\nTest disaster inserted successfully.")

else:
    print("\nTest disaster already exists.")

response = (
    client.table("disasters")
    .select("*")
    .eq("name", disaster["name"])
    .execute()
)

assert len(response.data) == 1

record = response.data[0]

for field in ["disaster_type", "location", "severity", "status"]:
    assert record[field] == disaster[field]

print("\nTEST DISASTER DETAILS")
print("-" * 40)

print("Disaster ID:", record["id"])
print("Name:", record["name"])
print("Type:", record["disaster_type"])
print("Location:", record["location"])
print("Severity:", record["severity"])
print("Status:", record["status"])

print("\nTest disaster verified successfully.")
