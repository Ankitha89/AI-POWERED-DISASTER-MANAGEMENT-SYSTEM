from getpass import getpass
from uuid import uuid4

from database.supabase_client import (
    get_supabase_client,
    get_authenticated_client
)

from hybrid_monitoring.supabase_monitoring_adapter import (
    get_monitoring_ground_reports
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

# 1. Retrieve verified ground reports

result = get_monitoring_ground_reports(
    client,
    disaster_id
)

assert result["verified_report_count"] == 2
assert result["all_ground_reports_verified"] is True

print("PASS: Both verified ground reports retrieved")

# 2. Verify report information

for report in result["ground_reports"]:

    assert report["ground_report_verified"] is True

    assert report["approved_report_id"] is not None

    assert report["verified_by"] is not None

    assert report["verified_at"] is not None

    assert report[
        "eligible_for_automatic_allocation"
    ] is False

    assert report["verification_status"] in [
        "Verified Ground Report",
        "Verified - Update Pending"
    ]

    print(
        f"PASS: {report['location']} - "
        f"{report['verification_status']}"
    )

print("PASS: Government verification metadata available")

# 3. Create temporary unverified village

test_name = (
    f"TEST Monitoring Village {uuid4().hex[:8]}"
)

village_id = None

try:

    village = client.table(
        "affected_villages"
    ).insert({
        "disaster_id": disaster_id,
        "village_name": test_name,
        "district": "Ballari",
        "population": 500,
        "latitude": 15.1394,
        "longitude": 76.9214
    }).execute().data[0]

    village_id = village["id"]

    print("PASS: Temporary unverified village created")

    # 4. Retrieve monitoring data again

    result = get_monitoring_ground_reports(
        client,
        disaster_id
    )

    assert result["verified_report_count"] == 2

    assert result["pending_report_count"] == 1

    assert result[
        "all_ground_reports_verified"
    ] is False

    print("PASS: Unverified village detected")

    # 5. Verify unverified village status

    pending = next(
        report
        for report in result["pending_reports"]
        if report["village_id"] == village_id
    )

    assert pending["verification_status"] == (
        "Awaiting Ground Report"
    )

    assert pending[
        "ground_report_verified"
    ] is False

    assert pending[
        "eligible_for_automatic_allocation"
    ] is False

    print("PASS: Awaiting Ground Report status")

    # 6. Ensure unverified data is excluded

    verified_ids = {
        report["village_id"]
        for report in result["ground_reports"]
    }

    assert village_id not in verified_ids

    print("PASS: Unverified assessment excluded")

finally:

    if village_id:

        client.table(
            "affected_villages"
        ).delete().eq(
            "id", village_id
        ).execute()

        remaining = client.table(
            "affected_villages"
        ).select("id").eq(
            "id", village_id
        ).execute().data

        assert not remaining

        print("PASS: Temporary test village removed")

# 7. Verify restored monitoring state

final_result = get_monitoring_ground_reports(
    client,
    disaster_id
)

assert final_result["verified_report_count"] == 2

assert final_result["pending_report_count"] == 0

assert final_result[
    "all_ground_reports_verified"
] is True

print("PASS: Original monitoring state restored")

print("\n==========================================")
print("MONITORING GROUND VERIFICATION TEST PASSED")
print("==========================================")