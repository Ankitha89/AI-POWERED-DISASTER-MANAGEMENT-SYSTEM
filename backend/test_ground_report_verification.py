from getpass import getpass
from uuid import uuid4
from math import isclose

from app import app
from database.supabase_client import get_supabase_client
from database.authorization import require_government
from severity_assessment.severity import assess_severity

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

api = app.test_client()

print("Government authentication: PASSED")

# Existing test report IDs

latest_report_id = "0d01cdf6-9bc7-49e9-8b9e-e983add23f2a"

older_report_id = "883066a5-c3c1-4298-8a0a-107ae99e8148"

village_id = "0fbc0b50-9922-4ad4-9816-5c6aa6023d84"

def get_report(report_id):

    return client.table("ground_reports").select(
        "*"
    ).eq("id", report_id).execute().data[0]


def get_village():

    return client.table("affected_villages").select(
        "*"
    ).eq("id", village_id).execute().data[0]


latest_url = (
    f"/api/ground-reports/{latest_report_id}/verify"
)

older_url = (
    f"/api/ground-reports/{older_report_id}/verify"
)

assert get_report(latest_report_id)["status"] == "pending"
assert get_report(older_report_id)["status"] == "pending"

print("Pending reports verification: PASSED")

# TEST 1: Missing authentication

response = api.post(
    latest_url,
    json={"decision": "approved"}
)

assert response.status_code == 401

print("Missing authentication: PASSED")

# TEST 2: Invalid authentication

response = api.post(
    latest_url,
    json={"decision": "approved"},
    headers={"Authorization": "Bearer invalid_token"}
)

assert response.status_code == 401

print("Invalid authentication: PASSED")

# TEST 3: Invalid decision

response = api.post(
    latest_url,
    json={"decision": "invalid"},
    headers=headers
)

assert response.status_code == 400

print("Invalid decision rejection: PASSED")

# TEST 4: Rejection without reason

response = api.post(
    older_url,
    json={"decision": "rejected"},
    headers=headers
)

assert response.status_code == 400

print("Missing rejection reason: PASSED")

# TEST 5: Nonexistent report

response = api.post(
    f"/api/ground-reports/{uuid4()}/verify",
    json={"decision": "approved"},
    headers=headers
)

assert response.status_code == 404

print("Nonexistent report rejection: PASSED")

# TEST 6: Approve latest report

response = api.post(
    latest_url,
    json={
        "decision": "approved",
        "notes": "TEST - Government verified ground report"
    },
    headers=headers
)

assert response.status_code == 200, response.get_json()

result = response.get_json()

assert result["decision"] == "approved"
assert result["village_updated"] is True

print("Ground report approval: PASSED")

# TEST 7: Verify approved report

report = get_report(latest_report_id)

assert report["status"] == "approved"
assert report["verified_by"] == auth.user.id
assert report["verified_at"] is not None

print("Approval storage: PASSED")

# TEST 8: Verify updated village data

village = get_village()

assert village["affected_population"] == 850
assert village["injured_people"] == 70
assert village["infrastructure_damage"] == 8.5
assert village["hazard_intensity"] == 9
assert village["severity"] == "critical"
assert village["approved_report_id"] == latest_report_id

print("Village data update: PASSED")

# TEST 9: Python and SQL severity consistency

python_result = assess_severity(
    850,
    70,
    8.5,
    9
)

assert python_result["severity"].lower() == "critical"

assert isclose(
    float(result["severity_score"]),
    float(python_result["total_score"]),
    abs_tol=0.005
)

print("Python and SQL severity consistency: PASSED")
print("Severity score:", result["severity_score"])

# TEST 10: Repeated approval

response = api.post(
    latest_url,
    json={"decision": "approved"},
    headers=headers
)

assert response.status_code == 409

print("Repeated approval prevention: PASSED")

# TEST 11: Older report approval

response = api.post(
    older_url,
    json={"decision": "approved"},
    headers=headers
)

assert response.status_code == 409

assert get_report(older_report_id)["status"] == "pending"
assert get_village() == village

print("Outdated report approval prevention: PASSED")

# TEST 12: Reject older report

response = api.post(
    older_url,
    json={
        "decision": "rejected",
        "notes": "TEST - Duplicate outdated ground report"
    },
    headers=headers
)

assert response.status_code == 200, response.get_json()

result = response.get_json()

assert result["decision"] == "rejected"
assert result["village_updated"] is False

print("Ground report rejection: PASSED")

# TEST 13: Verify rejected report

report = get_report(older_report_id)

assert report["status"] == "rejected"
assert report["verified_by"] == auth.user.id
assert report["verified_at"] is not None

print("Rejection storage: PASSED")

# TEST 14: Rejection must not modify village

assert get_village() == village

print("Rejected report isolation: PASSED")

print("\nALL GROUND REPORT VERIFICATION TESTS PASSED.")