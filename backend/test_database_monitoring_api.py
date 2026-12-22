
from getpass import getpass

from app import app

from database.supabase_client import get_supabase_client
from database.authorization import require_government


# Government authentication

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


# Retrieve test disaster

disasters = (
    client.table("disasters")
    .select("id,name")
    .eq("name", "TEST - Ballari Flood")
    .execute()
).data

assert len(disasters) == 1

disaster_id = disasters[0]["id"]

url = f"/api/disasters/{disaster_id}/monitor"

test_client = app.test_client()


# Test 1: Missing authentication

response = test_client.post(url)

assert response.status_code == 401

print("Missing authentication: PASSED")


# Test 2: Invalid authentication

response = test_client.post(
    url,
    headers={
        "Authorization": "Bearer invalid_token"
    }
)

assert response.status_code == 401

print("Invalid authentication: PASSED")


# Test 3: Valid Government authentication

response = test_client.post(
    url,
    headers={
        "Authorization": f"Bearer {token}"
    }
)

assert response.status_code == 200, response.get_json()

result = response.get_json()

print("Government authentication: PASSED")

print("\nMonitoring status:", result.get("status"))


# Test 4: Monitoring completion

assert result["status"] == "Monitoring Completed", result

print("Monitoring execution: PASSED")


# Test 5: Automatic allocation safety

assert result["automatic_allocation_enabled"] is False

assert result["allocation_result"] is None

print("Automatic allocation safety: PASSED")


print("\nALL DATABASE MONITORING API TESTS PASSED.")
