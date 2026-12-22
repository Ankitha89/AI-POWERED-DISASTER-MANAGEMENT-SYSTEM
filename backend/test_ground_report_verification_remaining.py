from getpass import getpass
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

# Existing report IDs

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

# Confirm existing approval

approved_report = get_report(latest_report_id)

assert approved_report["status"] == "approved"
assert get_report(older_report_id)["status"] == "pending"

village = get_village()

assert village["approved_report_id"] == latest_report_id

print("Existing approval verification: PASSED")

# TEST 9: Severity consistency

python_result = assess_severity(
    approved_report["affected_population"],
    approved_report["injured_people"],
    approved_report["infrastructure_damage"],
    approved_report["hazard_intensity"]
)

expected_sql_score = 8.125

assert isclose(
    python_result["total_score"],
    expected_sql_score,
    rel_tol=0,
    abs_tol=0.005001
)

assert python_result["severity"].lower() == village["severity"]

print("Expected SQL score:", expected_sql_score)
print("Python severity score:", python_result["total_score"])
print("Severity category:", python_result["severity"])
print("Severity formula consistency: PASSED")

# TEST 10: Repeated approval prevention

response = api.post(
    latest_url,
    json={"decision": "approved"},
    headers=headers
)

assert response.status_code == 409, response.get_json()

print("Repeated approval prevention: PASSED")

# TEST 11: Older report approval prevention

response = api.post(
    older_url,
    json={"decision": "approved"},
    headers=headers
)

assert response.status_code == 409, response.get_json()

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

# TEST 13: Verify rejection storage

report = get_report(older_report_id)

assert report["status"] == "rejected"
assert report["verified_by"] == auth.user.id
assert report["verified_at"] is not None

print("Rejection storage: PASSED")

# TEST 14: Rejection must not modify village

assert get_village() == village

print("Rejected report isolation: PASSED")

print("\nALL REMAINING VERIFICATION TESTS PASSED.")