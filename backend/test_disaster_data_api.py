
from app import app
from database.supabase_client import get_supabase_client
from getpass import getpass

client = app.test_client()

# Test 1: Without authentication
print("\nTEST 1: Without authentication")

response = client.get("/api/disaster-data")

print("Status:", response.status_code)
print(response.get_json())

assert response.status_code == 401


# Test 2: Invalid access token
print("\nTEST 2: Invalid access token")

response = client.get(
    "/api/disaster-data",
    headers={"Authorization": "Bearer invalid_token"}
)

print("Status:", response.status_code)
print(response.get_json())

assert response.status_code == 401


# Test 3: Valid authentication
print("\nTEST 3: Valid authentication")

email = input("Enter Supabase account email: ")
password = getpass("Enter password: ")

supabase = get_supabase_client()

auth = supabase.auth.sign_in_with_password({
    "email": email,
    "password": password
})

token = auth.session.access_token

response = client.get(
    "/api/disaster-data",
    headers={"Authorization": f"Bearer {token}"}
)

print("Status:", response.status_code)

assert response.status_code == 200

result = response.get_json()

for table, records in result["data"].items():
    print(f"{table}: {len(records)} records")

print("\nAll three API tests passed.")
