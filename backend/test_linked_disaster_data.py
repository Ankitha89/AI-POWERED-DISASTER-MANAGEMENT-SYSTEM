
from database.supabase_client import get_supabase_client
from database.authorization import require_government
from getpass import getpass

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


# 1. Retrieve test disaster

disasters = (
    client.table("disasters")
    .select("*")
    .eq("name", "TEST - Ballari Flood")
    .execute()
).data

assert len(disasters) == 1

disaster = disasters[0]
disaster_id = disaster["id"]

print("\nDISASTER")
print("Name:", disaster["name"])
print("Type:", disaster["disaster_type"])
print("Status:", disaster["status"])


# 2. Retrieve affected villages

villages = (
    client.table("affected_villages")
    .select("*")
    .eq("disaster_id", disaster_id)
    .execute()
).data

assert len(villages) == 2

village_ids = [v["id"] for v in villages]

print("\nAFFECTED VILLAGES")

for village in villages:
    print(
        village["village_name"],
        "- Affected:",
        village["affected_population"]
    )


# 3. Retrieve connected roads

roads = (
    client.table("roads")
    .select("*")
    .in_("village_id", village_ids)
    .execute()
).data

assert len(roads) == 4

centre_ids = list({
    road["relief_centre_id"]
    for road in roads
})

assert len(centre_ids) == 2

print("\nCONNECTED ROADS")

for road in roads:
    print(
        road["road_name"],
        "-",
        road["distance_km"],
        "km -",
        road["accessibility"]
    )


# 4. Retrieve connected relief centres

centres = (
    client.table("relief_centres")
    .select("*")
    .in_("id", centre_ids)
    .execute()
).data

assert len(centres) == 2

print("\nRELIEF CENTRES")

for centre in centres:
    print(
        centre["centre_name"],
        "- Capacity:",
        centre["capacity"]
    )


# 5. Retrieve linked inventory

inventory = (
    client.table("inventory")
    .select("*")
    .in_("relief_centre_id", centre_ids)
    .execute()
).data

assert len(inventory) == 6

print("\nLINKED INVENTORY")

centre_names = {
    centre["id"]: centre["centre_name"]
    for centre in centres
}

for record in inventory:
    print(
        centre_names[record["relief_centre_id"]],
        "-",
        record["resource_name"],
        ":",
        record["quantity"],
        record["unit"]
    )


# 6. Verify complete data retrieval

print("\nLINKED DATA SUMMARY")
print("-" * 40)

print("Disasters:", len(disasters))
print("Affected villages:", len(villages))
print("Relief centres:", len(centres))
print("Inventory records:", len(inventory))
print("Roads:", len(roads))

print("\nTotal affected population:",
      sum(v["affected_population"] for v in villages))

print("Total injured people:",
      sum(v["injured_people"] for v in villages))

print("\nALL LINKED DATABASE RECORDS VERIFIED.")
