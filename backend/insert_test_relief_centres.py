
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

centres = [
    {
        "centre_name": "TEST Relief Centre A",
        "location": "Ballari",
        "capacity": 1000,
        "current_occupancy": 0,
        "status": "active"
    },
    {
        "centre_name": "TEST Relief Centre B",
        "location": "Ballari",
        "capacity": 800,
        "current_occupancy": 0,
        "status": "active"
    }
]

print("\nChecking existing test relief centres...")

for centre in centres:

    existing = (
        client.table("relief_centres")
        .select("*")
        .eq("centre_name", centre["centre_name"])
        .execute()
    )

    if existing.data:
        print(centre["centre_name"], "already exists.")
        continue

    response = (
        client.table("relief_centres")
        .insert(centre)
        .execute()
    )

    if len(response.data) != 1:
        raise RuntimeError("Relief centre insertion not verified.")

    print(centre["centre_name"], "inserted successfully.")

print("\nVERIFYING TEST RELIEF CENTRES")

for centre in centres:

    response = (
        client.table("relief_centres")
        .select("id, centre_name, capacity, status")
        .eq("centre_name", centre["centre_name"])
        .execute()
    )

    assert len(response.data) == 1

    for record in response.data:
        print("\nCentre:", record["centre_name"])
        print("ID:", record["id"])
        print("Capacity:", record["capacity"])
        print("Status:", record["status"])

print("\nBoth test relief centres verified successfully.")
