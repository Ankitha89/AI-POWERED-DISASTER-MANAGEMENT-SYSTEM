from unittest.mock import MagicMock, patch

from hybrid_monitoring.supabase_monitoring_adapter import (
    get_monitoring_ground_reports
)

disaster_id = "test-disaster"

record = {
    "id": "test-village",
    "village_name": "Test Village",
    "disaster_id": disaster_id
}

module = (
    "hybrid_monitoring.supabase_monitoring_adapter"
)


def test_blocked_status(
    latest_report,
    reason,
    expected_status
):

    client = MagicMock()

    village_query = client.table.return_value

    village_query.select.return_value.eq.return_value.execute.return_value.data = [
        record
    ]

    report_query = (
        village_query.select.return_value
        .eq.return_value
        .eq.return_value
        .order.return_value
        .order.return_value
        .limit.return_value
    )

    report_query.execute.return_value.data = (
        [latest_report] if latest_report else []
    )

    verification = {
        "verified_villages": [],
        "blocked_villages": [{
            "village_id": "test-village",
            "reason": reason
        }],
        "allocation_allowed": False
    }

    with patch(
        f"{module}.validate_approved_ground_reports",
        return_value=verification
    ):

        result = get_monitoring_ground_reports(
            client,
            disaster_id
        )

    assert result["verified_report_count"] == 0

    assert result["all_ground_reports_verified"] is False

    assert result["ground_reports"] == []

    pending = result["pending_reports"][0]

    assert pending["verification_status"] == expected_status

    assert pending["ground_report_verified"] is False

    assert pending[
        "eligible_for_automatic_allocation"
    ] is False

    print("PASS:", expected_status)


# 1. No ground report

test_blocked_status(
    None,
    "No approved ground report",
    "Awaiting Ground Report"
)


# 2. Pending ground report

test_blocked_status(
    {
        "id": "pending-report",
        "status": "pending"
    },
    "No approved ground report",
    "Awaiting Government Verification"
)


# 3. Rejected ground report

test_blocked_status(
    {
        "id": "rejected-report",
        "status": "rejected"
    },
    "No approved ground report",
    "Ground Report Rejected"
)


# 4. Inconsistent approved assessment

test_blocked_status(
    {
        "id": "approved-report",
        "status": "approved"
    },
    "Village data differs from approved report",
    "Verification Required"
)


# 5. Verified report with pending update

client = MagicMock()

client.table.return_value.select.return_value.eq.return_value.execute.return_value.data = [
    record
]

verification = {
    "verified_villages": [{
        "village_id": "test-village",
        "approved_report_id": "approved-report",
        "verified_by": "government-user",
        "verified_at": "2026-12-10T10:00:00Z",
        "pending_update": True,
        "severity": "High",
        "severity_score": 6.0
    }],
    "blocked_villages": [],
    "allocation_allowed": True
}

mapped_village = {
    "population_affected": 500,
    "injured_people": 30,
    "infrastructure_damage": 7,
    "hazard_intensity": 8
}

with patch(
    f"{module}.validate_approved_ground_reports",
    return_value=verification
), patch(
    f"{module}.map_supabase_village",
    return_value=mapped_village
):

    result = get_monitoring_ground_reports(
        client,
        disaster_id
    )

assert result["verified_report_count"] == 1

assert result["pending_update_count"] == 1

report = result["ground_reports"][0]

assert report["verification_status"] == (
    "Verified - Update Pending"
)

assert report["ground_report_verified"] is True

assert report["population_affected"] == 500

assert report["pending_update"] is True

assert report[
    "eligible_for_automatic_allocation"
] is False

print("PASS: Verified - Update Pending")
print("PASS: Existing approved assessment preserved")

print("\n==========================================")
print("MONITORING STATUS REGRESSION TEST PASSED")
print("==========================================")