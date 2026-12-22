import requests
import json

from getpass import getpass
from uuid import uuid4

from database.supabase_client import get_supabase_client


BASE_URL = "http://127.0.0.1:5001/api"

DISASTER_ID = "900d5fb1-3169-4734-9828-b0aed680c621"

URL = (
    f"{BASE_URL}/disasters/"
    f"{DISASTER_ID}/village-verification"
)


# Test 1: Missing authentication

print("\nTEST 1: Missing authentication")

response = requests.get(URL, timeout=60)

assert response.status_code == 401, response.text

print("PASSED: Unauthenticated request rejected.")


# Test 2: Invalid authentication

print("\nTEST 2: Invalid authentication")

response = requests.get(
    URL,
    headers={
        "Authorization": "Bearer invalid_token"
    },
    timeout=60
)

assert response.status_code == 401, response.text

print("PASSED: Invalid token rejected.")


# Government authentication

print("\nGovernment Authentication")

email = input("Government email: ").strip()

password = getpass("Government password: ")

supabase = get_supabase_client()

auth = supabase.auth.sign_in_with_password({
    "email": email,
    "password": password
})

del password

assert auth.session is not None

headers = {
    "Authorization": (
        f"Bearer {auth.session.access_token}"
    )
}

print("PASSED: Government login successful.")


# Test 3: Approved Government access

print("\nTEST 3: Authenticated village verification")

response = requests.get(
    URL,
    headers=headers,
    timeout=60
)

assert response.status_code == 200, response.text

result = response.json()

assert result["status"] == "success"

data = result["data"]

assert data["disaster_id"] == DISASTER_ID

print("PASSED: Government verification API accessible.")


# Test 4: Village verification summary

print("\nTEST 4: Verification summary")

assert data["total_villages"] == 2

assert data["verified_count"] == 2

assert data["blocked_count"] == 0

assert data["pending_update_count"] == 0

assert data["all_ground_reports_verified"] is True

assert len(data["verified_villages"]) == 2

assert len(data["blocked_villages"]) == 0

print("PASSED: Village verification summary correct.")


# Test 5: Backend severity scores

print("\nTEST 5: Severity scores")

villages = {
    village["village_name"]: village
    for village in data["verified_villages"]
}

village_a = villages["TEST Village A"]

village_b = villages["TEST Village B"]

assert village_a["severity"] == "Critical"

assert abs(
    village_a["severity_score"] - 8.12
) < 0.001

assert village_b["severity"] == "Moderate"

assert abs(
    village_b["severity_score"] - 3.95
) < 0.001

print("PASSED: Village A severity is Critical.")

print("PASSED: Village A severity score is 8.12.")

print("PASSED: Village B severity is Moderate.")

print("PASSED: Village B severity score is 3.95.")


# Test 6: Verification metadata

print("\nTEST 6: Ground report metadata")

for village in data["verified_villages"]:

    assert village["village_id"]

    assert village["approved_report_id"]

    assert village["verified_by"]

    assert village["verified_at"]

    assert village["verification_status"] == "approved"

    assert village["pending_update"] is False

print("PASSED: Ground report metadata available.")


# Test 7: Verification-only safety flags

print("\nTEST 7: Verification-only safety")

assert data["verification_only"] is True

assert data["allocation_readiness_checked"] is False

assert "allocation_result" not in data

assert "allocation_allowed" not in data

assert "plan_id" not in data

print("PASSED: Verification-only response confirmed.")


# Test 8: Nonexistent disaster

print("\nTEST 8: Nonexistent disaster")

invalid_disaster_id = str(uuid4())

response = requests.get(
    f"{BASE_URL}/disasters/"
    f"{invalid_disaster_id}/village-verification",
    headers=headers,
    timeout=60
)

assert response.status_code == 400, response.text

print("PASSED: Nonexistent disaster rejected.")


# Display verification results

print("\n" + "=" * 60)

print("VILLAGE VERIFICATION RESULTS")

print("=" * 60)

print(json.dumps(data, indent=4))

print("\n" + "=" * 60)

print("ALL 8 VILLAGE VERIFICATION API TESTS PASSED")

print("=" * 60)