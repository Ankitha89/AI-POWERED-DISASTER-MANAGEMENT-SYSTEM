from getpass import getpass

from database.supabase_client import (
    get_supabase_client,
    get_authenticated_client
)

from hybrid_monitoring.database_monitoring_cycle import (
    run_database_monitoring_cycle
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

# 1. Execute monitoring cycle

print("\nRunning live hybrid monitoring...")

result = run_database_monitoring_cycle(
    client,
    disaster_id
)

print("Cycle status:", result["status"])

assert result["status"] in [
    "Monitoring Completed",
    "Monitoring Completed With Warnings"
], result

print("PASS: Database monitoring cycle executed")

# 2. Verify ground report summary

assert result["verified_ground_reports"] == 2

assert result["all_ground_reports_verified"] is True

assert result["monitored_locations"] == 2

print("PASS: Both verified villages monitored")

# 3. Expected verified assessment data

expected = {
    "TEST Village A": {
        "population_affected": 850,
        "injured_people": 70,
        "severity": "Critical"
    },
    "TEST Village B": {
        "population_affected": 400,
        "injured_people": 20,
        "severity": "Moderate"
    }
}

# 4. Verify individual monitoring results

for village in result["monitoring_results"]:

    name = village["location"]

    assert name in expected

    assert village["ground_report_verified"] is True

    assert village["monitoring_type"] == "Hybrid"

    assert village["verification_status"] in [
        "Verified Ground Report",
        "Verified - Update Pending"
    ]

    assert village["approved_report_id"] is not None

    assert village["verified_by"] is not None

    assert village["verified_at"] is not None

    assert village["severity_score"] is not None

    for field, value in expected[name].items():

        assert village[field] == value, (
            name, field, village[field], value
        )

    assert village[
        "eligible_for_automatic_allocation"
    ] is False

    print("\nVillage:", name)

    print(
        "Verification:",
        village["verification_status"]
    )

    print(
        "Affected population:",
        village["population_affected"]
    )

    print(
        "Injured people:",
        village["injured_people"]
    )

    print("Severity:", village["severity"])

    print(
        "Severity score:",
        village["severity_score"]
    )

    print(
        "Rainfall:",
        village["rainfall_24h"]
    )

    print(
        "Rainfall risk:",
        village["rainfall_risk"]
    )

    print(
        "River discharge:",
        village["river_discharge"]
    )

    print(
        "Monitoring errors:",
        village["monitoring_errors"]
    )

    print("PASS: Verified hybrid assessment")

assert {
    village["location"]
    for village in result["monitoring_results"]
} == set(expected)

# 5. Verify inventory information

assert result["inventory_data"] is not None, (
    result["inventory_error"]
)

inventory = result["inventory_data"]["inventory"]

assert inventory["food"] == 3000

assert inventory["water"] == 3000

assert inventory["medical"] == 20

print("\nPASS: Latest inventory retrieved")

# 6. Verify automatic allocation is disabled

assert result["automatic_allocation_enabled"] is False

assert result["allocation_result"] is None

print("PASS: Automatic allocation remains disabled")

print("PASS: No allocation plan generated")

# 7. Display warnings

if result["status"] == "Monitoring Completed With Warnings":

    print("\nMonitoring warnings detected")

    print(
        "Failed locations:",
        result["failed_locations"]
    )

    print(
        "Skipped locations:",
        result["skipped_locations"]
    )

    print(
        "Pending updates:",
        result["pending_update_count"]
    )

print("\n==========================================")
print("VERIFIED HYBRID MONITORING TEST PASSED")
print("==========================================")