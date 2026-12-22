from getpass import getpass

from app import app
from database.supabase_client import get_supabase_client
from database.authorization import require_government
from database.ground_report_validator import (
    validate_approved_ground_reports
)


# 1. Government authentication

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

api = app.test_client()

print("Government authentication: PASSED")


# 2. Retrieve test disaster and villages

disaster_id = "900d5fb1-3169-4734-9828-b0aed680c621"

villages = (
    client.table("affected_villages")
    .select("*")
    .eq("disaster_id", disaster_id)
    .execute()
).data

village_a = next(
    v for v in villages
    if v["village_name"] == "TEST Village A"
)

village_b = next(
    v for v in villages
    if v["village_name"] == "TEST Village B"
)

village_b_id = village_b["id"]

assert village_a["approved_report_id"] is not None
assert village_b["approved_report_id"] is None

print("Village retrieval: PASSED")


# 3. Submit ground report for Village B

response = api.post(
    f"/api/disasters/{disaster_id}/ground-reports",
    json={
        "village_id": village_b_id,
        "affected_population": 400,
        "injured_people": 20,
        "infrastructure_damage": 5,
        "hazard_intensity": 6,
        "description": "TEST - Village B ground report"
    },
    headers=headers
)

assert response.status_code == 201, response.get_json()

report = response.get_json()["data"]

report_id = report["id"]

assert report["status"] == "pending"

print("Village B ground report submission: PASSED")
print("Report ID:", report_id)


# 4. Confirm allocation remains blocked

verification = validate_approved_ground_reports(
    client,
    disaster_id,
    villages
)

assert verification["allocation_allowed"] is False

print("Allocation blocked before approval: PASSED")


# 5. Government approves Village B report

response = api.post(
    f"/api/ground-reports/{report_id}/verify",
    json={
        "decision": "approved",
        "notes": "TEST - Village B ground report verified"
    },
    headers=headers
)

assert response.status_code == 200, response.get_json()

result = response.get_json()

assert result["decision"] == "approved"
assert result["village_updated"] is True

print("Village B Government approval: PASSED")


# 6. Retrieve updated village data

updated_villages = (
    client.table("affected_villages")
    .select("*")
    .eq("disaster_id", disaster_id)
    .execute()
).data

updated_village_b = next(
    v for v in updated_villages
    if v["id"] == village_b_id
)

assert updated_village_b["approved_report_id"] == report_id
assert updated_village_b["affected_population"] == 400
assert updated_village_b["injured_people"] == 20
assert updated_village_b["infrastructure_damage"] == 5
assert updated_village_b["hazard_intensity"] == 6
assert updated_village_b["severity"] == "medium"

print("Village B data update: PASSED")


# 7. Verify overall disaster eligibility

verification = validate_approved_ground_reports(
    client,
    disaster_id,
    updated_villages
)

assert verification["total_villages"] == 2
assert verification["verified_count"] == 2
assert verification["blocked_count"] == 0
assert verification["allocation_allowed"] is True

print("Overall disaster verification: PASSED")

print("Verified villages:", verification["verified_count"])
print("Blocked villages:", verification["blocked_count"])
print("Allocation allowed:", verification["allocation_allowed"])

print("\nALL VILLAGE B APPROVAL TESTS PASSED.")