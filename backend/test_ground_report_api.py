from getpass import getpass

from app import app
from database.supabase_client import get_supabase_client
from database.authorization import require_government

# Government authentication

email = input("Government email: ").strip()
password = getpass("Password: ")

supabase = get_supabase_client()

auth = supabase.auth.sign_in_with_password({
    "email": email,
    "password": password
})

token = auth.session.access_token
client = require_government(token)

headers = {
    "Authorization": f"Bearer {token}"
}

print("Government authentication: PASSED")

# Retrieve test disaster

disaster = client.table("disasters").select(
    "id"
).eq(
    "name", "TEST - Ballari Flood"
).execute().data[0]

disaster_id = disaster["id"]

# Retrieve test village

village = client.table("affected_villages").select(
    "*"
).eq(
    "disaster_id", disaster_id
).eq(
    "village_name", "TEST Village A"
).execute().data[0]

village_id = village["id"]

api = app.test_client()

url = f"/api/disasters/{disaster_id}/ground-reports"

payload = {
    "village_id": village_id,
    "affected_population": 850,
    "injured_people": 70,
    "infrastructure_damage": 8.5,
    "hazard_intensity": 9,
    "description": "TEST - Ground report API"
}

# TEST 1: Missing authentication

response = api.post(url, json=payload)

assert response.status_code == 401

print("Missing authentication: PASSED")

# TEST 2: Invalid authentication

response = api.post(
    url,
    json=payload,
    headers={"Authorization": "Bearer invalid_token"}
)

assert response.status_code == 401

print("Invalid authentication: PASSED")

# TEST 3: Submit valid ground report

response = api.post(
    url,
    json=payload,
    headers=headers
)

assert response.status_code == 201, response.get_json()

result = response.get_json()
report = result["data"]
report_id = report["id"]

assert report["status"] == "pending"
assert report["submitted_by"] == auth.user.id
assert report["verified_by"] is None

print("Ground report submission: PASSED")
print("Report ID:", report_id)

# TEST 4: Retrieve ground reports

response = api.get(url, headers=headers)

assert response.status_code == 200

reports = response.get_json()["ground_reports"]

assert any(
    item["id"] == report_id
    for item in reports
)

print("Ground report retrieval: PASSED")

# TEST 5: Filter pending reports

response = api.get(
    url + "?status=pending",
    headers=headers
)

assert response.status_code == 200

reports = response.get_json()["ground_reports"]

assert all(
    item["status"] == "pending"
    for item in reports
)

assert any(
    item["id"] == report_id
    for item in reports
)

print("Pending report filtering: PASSED")

# TEST 6: Invalid report status

response = api.get(
    url + "?status=invalid",
    headers=headers
)

assert response.status_code == 400

print("Invalid status rejection: PASSED")

# TEST 7: Missing injury count

invalid_payload = payload.copy()
del invalid_payload["injured_people"]

response = api.post(
    url,
    json=invalid_payload,
    headers=headers
)

assert response.status_code == 400

print("Missing injury count rejection: PASSED")

# TEST 8: Invalid injury count

response = api.post(
    url,
    json={**payload, "injured_people": 900},
    headers=headers
)

assert response.status_code == 400

print("Invalid injury count rejection: PASSED")

# TEST 9: Village data remains unchanged

current_village = client.table(
    "affected_villages"
).select("*").eq(
    "id", village_id
).execute().data[0]

assert current_village == village

print("Unverified report isolation: PASSED")

print("\nALL GROUND REPORT API TESTS PASSED.")