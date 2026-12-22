from database.supabase_client import get_supabase_client
from database.authorization import require_government

from database.ai_data_mapper import (
    map_supabase_villages,
    map_supabase_inventory
)

from getpass import getpass
import json


# 1. Government authentication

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


# 2. Retrieve test disaster

disasters = (
    client.table("disasters")
    .select("*")
    .eq("name", "TEST - Ballari Flood")
    .execute()
).data

assert len(disasters) == 1

disaster_id = disasters[0]["id"]

print("\nDisaster:", disasters[0]["name"])


# 3. Retrieve affected villages

villages = (
    client.table("affected_villages")
    .select("*")
    .eq("disaster_id", disaster_id)
    .execute()
).data

assert len(villages) == 2

village_ids = [v["id"] for v in villages]

raw_village_lookup = {
    village["village_name"]: village
    for village in villages
}

# Verify current test assessment data

expected_assessments = {
    "TEST Village A": {
        "affected_population": 850,
        "injured_people": 70,
        "infrastructure_damage": 8.5,
        "hazard_intensity": 9
    },
    "TEST Village B": {
        "affected_population": 400,
        "injured_people": 20,
        "infrastructure_damage": 5,
        "hazard_intensity": 6
    }
}

assert set(raw_village_lookup) == set(expected_assessments)

for name, expected_fields in expected_assessments.items():

    for field, expected_value in expected_fields.items():

        actual_value = raw_village_lookup[name][field]

        assert actual_value == expected_value, (
            f"{name}: {field} expected "
            f"{expected_value}, received {actual_value}"
        )

print("\nVerified test assessment inputs: PASSED")


# 4. Retrieve connected roads

roads = (
    client.table("roads")
    .select("*")
    .in_("village_id", village_ids)
    .execute()
).data

assert len(roads) == 4

# Initial pooled inventory test requires all roads open

assert all(
    road["accessibility"] == "open"
    for road in roads
)

centre_ids = list({
    road["relief_centre_id"]
    for road in roads
})

assert len(centre_ids) == 2


# 5. Retrieve relief centres

centres = (
    client.table("relief_centres")
    .select("*")
    .in_("id", centre_ids)
    .execute()
).data

assert len(centres) == 2

assert all(
    centre["status"] == "active"
    for centre in centres
)

assert {c["centre_name"] for c in centres} == {
    "TEST Relief Centre A",
    "TEST Relief Centre B"
}


# 6. Retrieve inventory

inventory = (
    client.table("inventory")
    .select("*")
    .in_("relief_centre_id", centre_ids)
    .execute()
).data

assert len(inventory) == 6


# 7. Connect village AI mapper

mapped_villages = map_supabase_villages(villages)

print("\nMAPPED AI VILLAGE DATA")

print(json.dumps(mapped_villages, indent=4))


# 8. Connect inventory mapper

mapped_inventory = map_supabase_inventory(
    inventory,
    centre_ids
)

print("\nMAPPED AI INVENTORY")

print(json.dumps(mapped_inventory, indent=4))


# 9. Verify AI inputs

assert len(mapped_villages) == 2

village_lookup = {
    village["location"]: village
    for village in mapped_villages
}

assert village_lookup["TEST Village A"]["severity"] == "Critical"

assert village_lookup["TEST Village B"]["severity"] == "Moderate"


# Verify expected severity scores

expected_scores = {
    "TEST Village A": 8.12,
    "TEST Village B": 3.95
}

for name, expected_score in expected_scores.items():

    actual_score = village_lookup[name]["severity_score"]

    assert abs(actual_score - expected_score) < 0.001, (
        f"{name}: expected severity score "
        f"{expected_score}, received {actual_score}"
    )

    print(
        f"{name}: severity score "
        f"{actual_score} - PASSED"
    )


# Verify mapped inventory

assert mapped_inventory == {
    "food": 3000,
    "water": 3000,
    "medical": 20
}, f"Unexpected inventory: {mapped_inventory}"


print("\nVillage mapping: PASSED")
print("Severity assessment: PASSED")
print("Inventory mapping: PASSED")

print("\nDATABASE-TO-AI MAPPING SUCCESSFUL.")