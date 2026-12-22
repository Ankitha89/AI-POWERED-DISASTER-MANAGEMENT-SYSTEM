
from getpass import getpass
import json

from database.supabase_client import get_supabase_client
from database.authorization import require_government

from hybrid_monitoring.supabase_monitoring_adapter import (
    get_monitoring_inventory
)


# Government authentication

email = input("Enter Government account email: ").strip()
password = getpass("Enter password: ")

supabase = get_supabase_client()

auth = supabase.auth.sign_in_with_password({
    "email": email,
    "password": password
})

client = require_government(auth.session.access_token)

print("\nGovernment authorization verified.")


# Retrieve test disaster

disasters = (
    client.table("disasters")
    .select("id,name")
    .eq("name", "TEST - Ballari Flood")
    .execute()
).data

assert len(disasters) == 1

disaster_id = disasters[0]["id"]

print("\nDisaster:", disasters[0]["name"])


# Retrieve monitoring inventory

result = get_monitoring_inventory(
    client,
    disaster_id
)

print("\nMonitoring inventory data:")
print(json.dumps(result, indent=4))


# Validate relief centres

assert result["active_centre_count"] == 2

print("\nActive relief centres: PASSED")


# Validate inventory records

assert result["inventory_record_count"] == 6

print("Inventory record count: PASSED")


# Validate resource quantities

inventory = result["inventory"]

assert inventory["food"] == 3000
assert inventory["water"] == 3000
assert inventory["medical"] == 20

print("Resource quantities: PASSED")


# Validate monitoring safety flags

assert result["monitoring_only"] is True
assert result["allocation_ready"] is False

print("Monitoring safety flags: PASSED")


# Display final inventory

print("\nFood:", inventory["food"], "meals")
print("Water:", inventory["water"], "litres")
print("Medical:", inventory["medical"], "kits")

print("\nMONITORING INVENTORY TEST PASSED.")
