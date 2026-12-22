from getpass import getpass
import json

from database.supabase_client import get_supabase_client
from database.authorization import require_government

from hybrid_monitoring.supabase_monitoring_adapter import (
    get_monitoring_ground_reports
)


# 1. Government authentication

email = input("Enter Government account email: ").strip()
password = getpass("Enter password: ")

supabase = get_supabase_client()

auth = supabase.auth.sign_in_with_password({
    "email": email,
    "password": password
})

client = require_government(auth.session.access_token)

print("\nPASS: Government authorization")


# 2. Retrieve test disaster

disaster_id = "900d5fb1-3169-4734-9828-b0aed680c621"

disasters = client.table("disasters").select(
    "id,name,status"
).eq(
    "id", disaster_id
).execute().data

assert len(disasters) == 1
assert disasters[0]["name"] == "TEST - Ballari Flood"
assert disasters[0]["status"] == "active"

print("PASS: Test disaster verified")


# 3. Retrieve original village records

villages = client.table("affected_villages").select(
    "*"
).eq(
    "disaster_id", disaster_id
).execute().data

assert len(villages) == 2

village_records = {
    village["village_name"]: village
    for village in villages
}

expected = {
    "TEST Village A": {
        "population_affected": 850,
        "injured_people": 70,
        "infrastructure_damage": 8.5,
        "hazard_intensity": 9,
        "severity": "Critical"
    },
    "TEST Village B": {
        "population_affected": 400,
        "injured_people": 20,
        "infrastructure_damage": 5,
        "hazard_intensity": 6,
        "severity": "Moderate"
    }
}

assert set(village_records) == set(expected)

for name, values in expected.items():

    village = village_records[name]

    assert village["affected_population"] == (
        values["population_affected"]
    )

    assert village["injured_people"] == (
        values["injured_people"]
    )

    assert village["infrastructure_damage"] == (
        values["infrastructure_damage"]
    )

    assert village["hazard_intensity"] == (
        values["hazard_intensity"]
    )

    assert village["approved_report_id"] is not None

print("PASS: Original village assessment data")


# 4. Retrieve monitoring ground reports

result = get_monitoring_ground_reports(
    client,
    disaster_id
)

print("\nGround report data:")
print(json.dumps(result, indent=4))


# 5. Validate report counts

assert result["complete_report_count"] == 2
assert result["verified_report_count"] == 2
assert result["pending_report_count"] == 0

assert result["all_ground_reports_verified"] is True

assert len(result["ground_reports"]) == 2

print("\nPASS: Ground report counts")


# 6. Validate village assessments

reports = {
    report["location"]: report
    for report in result["ground_reports"]
}

assert set(reports) == set(expected)

for name, values in expected.items():

    report = reports[name]

    for field, expected_value in values.items():

        assert report[field] == expected_value, (
            name,
            field,
            report[field],
            expected_value
        )

    print(f"PASS: {name} assessment")


# 7. Validate Government verification

for name, report in reports.items():

    assert report["ground_report_verified"] is True

    assert report["approved_report_id"] == (
        village_records[name]["approved_report_id"]
    )

    assert report["verified_by"] is not None
    assert report["verified_at"] is not None

    assert report["verification_status"] in [
        "Verified Ground Report",
        "Verified - Update Pending"
    ]

    print(f"PASS: {name} verification metadata")


# 8. Verify automatic allocation safety

for report in result["ground_reports"]:

    assert report[
        "eligible_for_automatic_allocation"
    ] is False

print("PASS: Automatic allocation remains disabled")


# 9. Final summary

print("\nComplete reports:", result["complete_report_count"])
print("Verified reports:", result["verified_report_count"])
print("Pending reports:", result["pending_report_count"])

print("\n==========================================")
print("GROUND REPORT RETRIEVAL TEST PASSED")
print("==========================================")