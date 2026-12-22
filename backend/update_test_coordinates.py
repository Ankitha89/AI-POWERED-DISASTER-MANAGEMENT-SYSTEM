from getpass import getpass

from database.supabase_client import get_supabase_client
from database.authorization import require_government


# Government authentication

email = input("Enter Government account email: ").strip()
password = getpass("Enter password: ")

supabase = get_supabase_client()

auth = supabase.auth.sign_in_with_password({
    "email": email,
    "password": password
})

client = require_government(
    auth.session.access_token
)

print("\nGovernment authorization verified.")


# Retrieve the existing test disaster

disasters = (
    client.table("disasters")
    .select("id")
    .eq("name", "TEST - Ballari Flood")
    .execute()
).data

assert len(disasters) == 1, "Test disaster not found"

disaster_id = disasters[0]["id"]


# Demonstration coordinates

coordinates = {
    "TEST Village A": {
        "latitude": 15.1394,
        "longitude": 76.9214
    },
    "TEST Village B": {
        "latitude": 15.1800,
        "longitude": 76.9500
    }
}

protected_fields = [
    "affected_population",
    "injured_people",
    "infrastructure_damage",
    "hazard_intensity",
    "severity",
    "approved_report_id"
]

updated_count = 0
skipped_count = 0


# Update only the two fictional test villages

for village_name, values in coordinates.items():

    records = (
        client.table("affected_villages")
        .select("*")
        .eq("disaster_id", disaster_id)
        .eq("village_name", village_name)
        .execute()
    ).data

    assert len(records) == 1, (
        "Test village not found or duplicated"
    )

    record = records[0]

    # Skip villages that already have correct coordinates

    if (
        record["latitude"] == values["latitude"]
        and record["longitude"] == values["longitude"]
    ):

        print(village_name, "- Already updated")

        skipped_count += 1

        continue

    # Never overwrite existing coordinates

    assert record["latitude"] is None, (
        f"{village_name}: Existing latitude will not be overwritten"
    )

    assert record["longitude"] is None, (
        f"{village_name}: Existing longitude will not be overwritten"
    )

    original_version = record["row_version"]

    # Update coordinates through secure RPC

    updated = client.rpc(
        "update_affected_village",
        {
            "p_village_id": record["id"],
            "p_expected_version": original_version,
            "p_district": record["district"],
            "p_population": record["population"],
            "p_latitude": values["latitude"],
            "p_longitude": values["longitude"]
        }
    ).execute().data

    # Verify updated record

    assert updated["id"] == record["id"]

    assert updated["disaster_id"] == disaster_id

    assert updated["village_name"] == village_name

    assert updated["latitude"] == values["latitude"]

    assert updated["longitude"] == values["longitude"]

    assert updated["population"] == record["population"]

    assert updated["district"] == record["district"]

    assert updated["row_version"] == (
        original_version + 1
    )

    # Verify assessment fields remain unchanged

    for field in protected_fields:

        assert updated[field] == record[field], (
            f"Protected field changed: {field}"
        )

    updated_count += 1

    print(
        village_name,
        "- Coordinates updated securely"
    )

    print(
        village_name,
        "- Protected fields preserved"
    )

    print(
        village_name,
        "- Row version increment verified"
    )


print("\n==========================================")
print("TEST VILLAGE COORDINATE CHECK COMPLETED")
print("Villages updated:", updated_count)
print("Villages already configured:", skipped_count)
print("==========================================")