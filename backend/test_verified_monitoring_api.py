from getpass import getpass

from app import app

from database.supabase_client import (
    get_supabase_client
)

disaster_id = "900d5fb1-3169-4734-9828-b0aed680c621"

endpoint = f"/api/disasters/{disaster_id}/monitor"

api = app.test_client()

# 1. Test without authentication

response = api.post(endpoint)

assert response.status_code == 401

print("PASS: Unauthenticated request blocked")

# 2. Test invalid authentication

response = api.post(
    endpoint,
    headers={
        "Authorization": "Bearer invalid-token"
    }
)

assert response.status_code == 401

print("PASS: Invalid authentication blocked")

# 3. Government authentication

email = input("\nGovernment email: ")
password = getpass("Government password: ")

supabase = get_supabase_client()

session = supabase.auth.sign_in_with_password({
    "email": email,
    "password": password
}).session

headers = {
    "Authorization": f"Bearer {session.access_token}"
}

print("PASS: Government authentication")

# 4. Execute authenticated monitoring

print("\nRunning authenticated monitoring API...")

response = api.post(
    endpoint,
    headers=headers
)

assert response.status_code == 200, response.get_json()

result = response.get_json()

print("PASS: Authenticated monitoring API")

# 5. Verify monitoring response

assert result["disaster_id"] == disaster_id

assert result["status"] in [
    "Monitoring Completed",
    "Monitoring Completed With Warnings"
]

assert result["monitoring_mode"] == (
    "Database-driven Hybrid"
)

assert result["monitored_locations"] == 2

print("PASS: Monitoring response validated")

# 6. Verify ground report summary

assert result["verified_ground_reports"] == 2

assert result["all_ground_reports_verified"] is True

assert len(
    result["village_verification_statuses"]
) == 2

print("PASS: Ground report verification summary")

# 7. Verify individual village data

for village in result["monitoring_results"]:

    assert village["ground_report_verified"] is True

    assert village["verification_status"] in [
        "Verified Ground Report",
        "Verified - Update Pending"
    ]

    assert village["approved_report_id"] is not None

    assert village["verified_by"] is not None

    assert village["verified_at"] is not None

    assert village["severity"] is not None

    assert village["severity_score"] is not None

    assert village["monitoring_type"] == "Hybrid"

    assert village[
        "eligible_for_automatic_allocation"
    ] is False

    print(
        "PASS:",
        village["location"],
        "-",
        village["verification_status"]
    )

# 8. Verify inventory

assert result["inventory_data"] is not None

inventory = result["inventory_data"]["inventory"]

assert inventory == {
    "food": 3000,
    "water": 3000,
    "medical": 20
}

print("PASS: Inventory information available")

# 9. Verify automatic allocation protection

assert result["automatic_allocation_enabled"] is False

assert result["allocation_result"] is None

print("PASS: Automatic allocation disabled")

# 10. Display monitoring summary

print("\nMonitoring status:", result["status"])

print(
    "Verified reports:",
    result["verified_ground_reports"]
)

print(
    "Pending updates:",
    result["pending_update_count"]
)

print(
    "Failed locations:",
    result["failed_locations"]
)

print("\n==========================================")
print("VERIFIED MONITORING API TEST PASSED")
print("==========================================")