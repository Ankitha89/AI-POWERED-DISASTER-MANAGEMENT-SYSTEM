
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
    .select("id, name")
    .eq("name", "TEST - Ballari Flood")
    .execute()
)

if len(response.data) != 1:
    raise ValueError("Expected exactly one test disaster.")

disaster_id = response.data[0]["id"]

print("\nTest disaster found.")
print("Disaster ID:", disaster_id)

# Prepare affected villages

villages = [
    {
        "disaster_id": disaster_id,
        "village_name": "TEST Village A",
        "district": "Ballari",
        "population": 1000,
        "affected_population": 800,
        "injured_people": 60,
        "infrastructure_damage": 8,
        "hazard_intensity": 9,
        "severity": "critical"
    },
    {
        "disaster_id": disaster_id,
        "village_name": "TEST Village B",
        "district": "Ballari",
        "population": 600,
        "affected_population": 400,
        "injured_people": 20,
        "infrastructure_damage": 5,
        "hazard_intensity": 6,
        "severity": "medium"
    }
]

# Insert and verify villages

for village in villages:

    existing = (
        client.table("affected_villages")
        .select("*")
        .eq("disaster_id", disaster_id)
        .eq("village_name", village["village_name"])
        .execute()
    )

    if not existing.data:

        client.table("affected_villages").insert(
            village
        ).execute()

        print("\n", village["village_name"],
              "inserted successfully.")

    else:
        print("\n", village["village_name"],
              "already exists.")

    verified = (
        client.table("affected_villages")
        .select("*")
        .eq("disaster_id", disaster_id)
        .eq("village_name", village["village_name"])
        .execute()
    )

    assert len(verified.data) == 1

    record = verified.data[0]

    for field, value in village.items():
        assert record[field] == value, (
            f"Mismatch in {field}"
        )

    print("Village ID:", record["id"])
    print("Affected population:",
          record["affected_population"])
    print("Injured people:", record["injured_people"])
    print("Infrastructure damage:",
          record["infrastructure_damage"])
    print("Hazard intensity:", record["hazard_intensity"])
    print("Severity:", record["severity"])

print("\nBoth test villages verified successfully.")
