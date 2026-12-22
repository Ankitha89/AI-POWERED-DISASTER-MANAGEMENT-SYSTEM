
from getpass import getpass
import json

from database.supabase_client import get_supabase_client
from database.authorization import require_government

from hybrid_monitoring.database_monitoring_cycle import (
    run_database_monitoring_cycle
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

print("\nGovernment authorization verified.")


# 2. Retrieve test disaster

disasters = (
    client.table("disasters")
    .select("id,name")
    .eq("name", "TEST - Ballari Flood")
    .execute()
).data

assert len(disasters) == 1

disaster_id = disasters[0]["id"]

print("\nDisaster:", disasters[0]["name"])


# 3. Execute monitoring cycle

print("\nStarting database-driven monitoring cycle...")

result = run_database_monitoring_cycle(
    client,
    disaster_id
)

print(json.dumps(result, indent=4))


# 4. Validate monitoring locations

assert result["monitored_locations"] == 2
assert len(result["skipped_locations"]) == 0
assert len(result["failed_locations"]) == 0

print("\nMonitoring locations: PASSED")


# 5. Validate ground reports

assert result["complete_ground_reports"] == 2
assert len(result["pending_ground_reports"]) == 0

print("Ground report retrieval: PASSED")


# 6. Validate hybrid monitoring

for record in result["monitoring_results"]:

    assert record["monitoring_type"] == "Hybrid"

    assert record["report_status"] == "Ground Report Received"

    assert record["injured_people"] is not None

    assert record["verification_status"] == "Not Established"

print("Hybrid monitoring integration: PASSED")


# 7. Validate inventory

assert result["inventory_error"] is None

inventory = result["inventory_data"]["inventory"]

assert inventory["food"] == 3000
assert inventory["water"] == 3000
assert inventory["medical"] == 20

print("Inventory integration: PASSED")


# 8. Validate allocation safety

assert result["automatic_allocation_enabled"] is False
assert result["allocation_result"] is None

for record in result["monitoring_results"]:

    assert record[
        "eligible_for_automatic_allocation"
    ] is False

print("Automatic allocation safety: PASSED")


# 9. Display final status

print("\nMonitoring status:", result["status"])

print("Monitored locations:", result["monitored_locations"])

print("\nDATABASE MONITORING INTEGRATION TEST PASSED.")

if result["status"] == "Monitoring Completed With Warnings":

    print("WARNING: Inspect live monitoring errors.")

else:

    print("Monitoring cycle completed without reported warnings.")
