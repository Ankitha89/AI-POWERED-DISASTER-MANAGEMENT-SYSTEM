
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


# Retrieve test disaster ID

response = (
    client.table("disasters")
    .select("id")
    .eq("name", "TEST - Ballari Flood")
    .execute()
)

assert len(response.data) == 1

disaster_id = response.data[0]["id"]


# Retrieve test village IDs

village_ids = {}

for name in ["TEST Village A", "TEST Village B"]:

    response = (
        client.table("affected_villages")
        .select("id")
        .eq("disaster_id", disaster_id)
        .eq("village_name", name)
        .execute()
    )

    assert len(response.data) == 1

    village_ids[name] = response.data[0]["id"]


# Retrieve test relief centre IDs

centre_ids = {}

for name in [
    "TEST Relief Centre A",
    "TEST Relief Centre B"
]:

    response = (
        client.table("relief_centres")
        .select("id")
        .eq("centre_name", name)
        .execute()
    )

    assert len(response.data) == 1

    centre_ids[name] = response.data[0]["id"]

print("\nVillage and relief centre IDs verified.")


# Prepare road connections

connections = [
    ("TEST Road 1", "TEST Village A",
     "TEST Relief Centre A", 5),

    ("TEST Road 2", "TEST Village A",
     "TEST Relief Centre B", 10),

    ("TEST Road 3", "TEST Village B",
     "TEST Relief Centre A", 8),

    ("TEST Road 4", "TEST Village B",
     "TEST Relief Centre B", 4)
]


# Insert and verify road records

for name, village, centre, distance in connections:

    road = {
        "road_name": name,
        "village_id": village_ids[village],
        "relief_centre_id": centre_ids[centre],
        "accessibility": "open",
        "distance_km": distance
    }

    existing = (
        client.table("roads")
        .select("*")
        .eq("road_name", name)
        .eq("village_id", village_ids[village])
        .eq("relief_centre_id", centre_ids[centre])
        .execute()
    )

    if not existing.data:

        client.table("roads").insert(road).execute()

        print(f"\n{name}: inserted successfully")

    else:
        print(f"\n{name}: already exists")

    verified = (
        client.table("roads")
        .select("*")
        .eq("road_name", name)
        .eq("village_id", village_ids[village])
        .eq("relief_centre_id", centre_ids[centre])
        .execute()
    )

    assert len(verified.data) == 1

    record = verified.data[0]

    for field, value in road.items():
        assert record[field] == value

    print("Village:", village)
    print("Relief centre:", centre)
    print("Distance:", distance, "km")
    print("Accessibility:", record["accessibility"])

print("\nAll four test roads verified successfully.")
