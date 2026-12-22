
from getpass import getpass
from database.supabase_client import get_supabase_client
from database.authorization import require_government
from hybrid_monitoring.supabase_monitoring_adapter import (
    get_monitoring_locations
)
import json


# Government authentication

email = input("Enter Government account email: ").strip()
password = getpass("Enter password: ")

supabase = get_supabase_client()

auth = supabase.auth.sign_in_with_password({
    "email": email,
    "password": password
})

token = auth.session.access_token

client = require_government(token)

print("\nGovernment authorization verified.")


# Retrieve existing test disaster

disasters = (
    client.table("disasters")
    .select("id,name")
    .eq("name", "TEST - Ballari Flood")
    .execute()
).data

assert len(disasters) == 1, "Test disaster not found or duplicated"

disaster_id = disasters[0]["id"]

print("\nDisaster:", disasters[0]["name"])


# Retrieve monitoring locations

result = get_monitoring_locations(
    client,
    disaster_id
)

print("\nMonitoring location data:")

print(json.dumps(result, indent=4))


# Validate retrieved records

locations = result["locations"]
skipped = result["skipped_locations"]

assert len(locations) + len(skipped) == 2

for location in locations:

    assert -90 <= location["latitude"] <= 90
    assert -180 <= location["longitude"] <= 180

print("\nValid locations:", len(locations))
print("Skipped locations:", len(skipped))

if locations:
    print("\nMONITORING LOCATION TEST PASSED.")
else:
    print("\nNo valid monitoring coordinates available.")
print("\nChecking original village coordinates:")

records = (
    client.table("affected_villages")
    .select("village_name,latitude,longitude")
    .eq("disaster_id", disaster_id)
    .execute()
).data

for record in records:
    print(
        record["village_name"],
        "| Latitude:", record["latitude"],
        "| Longitude:", record["longitude"]
    )