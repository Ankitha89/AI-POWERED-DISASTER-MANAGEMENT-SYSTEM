from getpass import getpass

from app import app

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

assert client.rpc(
    "is_approved_government"
).execute().data is True

print("\nPASS: Government authentication")

disaster_id = "900d5fb1-3169-4734-9828-b0aed680c621"

village = client.table(
    "affected_villages"
).select("*").eq(
    "disaster_id", disaster_id
).eq(
    "village_name", "TEST Village A"
).single().execute().data

village_id = village["id"]
previous_report_id = village["approved_report_id"]

assert previous_report_id is not None

print("PASS: Existing verified village retrieved")

headers = {
    "Authorization": f"Bearer {session.access_token}"
}

api = app.test_client()

# 1. Submit a new ground report

report_data = {
    "village_id": village_id,
    "affected_population": village["affected_population"],
    "injured_people": village["injured_people"],
    "infrastructure_damage": village["infrastructure_damage"],
    "hazard_intensity": village["hazard_intensity"],
    "description": "TEST - Secure ground report approval"
}

response = api.post(
    f"/api/disasters/{disaster_id}/ground-reports",
    json=report_data,
    headers=headers
)

assert response.status_code == 201, response.get_json()

report = response.get_json()["data"]
report_id = report["id"]

assert report["status"] == "pending"

print("PASS: Ground report submitted")

# 2. Confirm submission does not change village

pending_village = client.table(
    "affected_villages"
).select("*").eq(
    "id", village_id
).single().execute().data

assert pending_village["approved_report_id"] == previous_report_id

print("PASS: Pending report does not overwrite village")

# 3. Approve ground report

response = api.post(
    f"/api/ground-reports/{report_id}/verify",
    json={
        "decision": "approved",
        "notes": "TEST - Protected field approval verification"
    },
    headers=headers
)

assert response.status_code == 200, response.get_json()

result = response.get_json()

assert result["decision"] == "approved"
assert result["village_updated"] is True

print("PASS: Secure ground report approval")

# 4. Verify protected village fields

updated = client.table(
    "affected_villages"
).select("*").eq(
    "id", village_id
).single().execute().data

assert updated["approved_report_id"] == report_id

for field in [
    "affected_population",
    "injured_people",
    "infrastructure_damage",
    "hazard_intensity",
    "severity"
]:

    assert updated[field] == village[field], field

print("PASS: Protected village fields updated securely")
print("PASS: Existing assessment values preserved")
print("PASS: Approved report reference updated")

# 5. Verify Government identity

verified_report = client.table(
    "ground_reports"
).select("*").eq(
    "id", report_id
).single().execute().data

assert verified_report["status"] == "approved"

assert verified_report["verified_by"] == str(
    session.user.id
)

assert verified_report["verified_at"] is not None

print("PASS: Government verification identity recorded")

# 6. Verify allocation eligibility

response = api.get(
    f"/api/disasters/{disaster_id}/ai-data",
    headers=headers
)

assert response.status_code == 200, response.get_json()

verification = response.get_json()["data"][
    "ground_report_verification"
]

assert verification["allocation_allowed"] is True

print("PASS: Disaster remains eligible for allocation")

print("\n==========================================")
print("SECURE GROUND REPORT APPROVAL TEST PASSED")
print("==========================================")
