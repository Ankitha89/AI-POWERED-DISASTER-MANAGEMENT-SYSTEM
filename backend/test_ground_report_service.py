from getpass import getpass

from database.supabase_client import get_supabase_client
from database.authorization import require_government

from database.ground_report_service import (
    create_ground_report
)


# Government authentication

email = input("Enter Government email: ").strip()
password = getpass("Enter password: ")

supabase = get_supabase_client()

auth = supabase.auth.sign_in_with_password({
    "email": email,
    "password": password
})

client = require_government(auth.session.access_token)

print("\nGovernment authorization: PASSED")


# Retrieve test disaster

disasters = client.table("disasters").select(
    "id, name"
).eq(
    "name", "TEST - Ballari Flood"
).execute().data

assert len(disasters) == 1

disaster_id = disasters[0]["id"]

print("Disaster retrieval: PASSED")


# Retrieve test village

villages = client.table("affected_villages").select(
    "*"
).eq(
    "disaster_id", disaster_id
).eq(
    "village_name", "TEST Village A"
).execute().data

assert len(villages) == 1

original_village = villages[0]
village_id = original_village["id"]

print("Village retrieval: PASSED")


# TEST 1: Submit valid ground report

report = create_ground_report(
    client=client,
    disaster_id=disaster_id,
    village_id=village_id,
    affected_population=850,
    injured_people=70,
    infrastructure_damage=8.5,
    hazard_intensity=9,
    description="TEST - Ground report submission"
)

assert report["status"] == "pending"
assert report["submitted_by"] == auth.user.id
assert report["verified_by"] is None
assert report["verified_at"] is None

print("Ground report submission: PASSED")
print("Report ID:", report["id"])
print("Report status:", report["status"])


# TEST 2: Verify stored report

stored = client.table("ground_reports").select(
    "*"
).eq(
    "id", report["id"]
).execute().data

assert len(stored) == 1
assert stored[0]["affected_population"] == 850
assert stored[0]["injured_people"] == 70

print("Ground report storage: PASSED")


# TEST 3: Ensure village data remains unchanged

current_village = client.table(
    "affected_villages"
).select("*").eq(
    "id", village_id
).execute().data[0]

assert current_village == original_village

print("Unverified report isolation: PASSED")


# TEST 4: Invalid input validation

valid_data = {
    "affected_population": 850,
    "injured_people": 70,
    "infrastructure_damage": 8.5,
    "hazard_intensity": 9
}

invalid_cases = [
    ("Negative population", {
        "affected_population": -1
    }),
    ("Excessive injuries", {
        "injured_people": 900
    }),
    ("Missing injuries", {
        "injured_people": None
    }),
    ("Invalid damage score", {
        "infrastructure_damage": 11
    }),
    ("Invalid hazard score", {
        "hazard_intensity": -1
    }),
    ("Invalid population type", {
        "affected_population": "850"
    })
]

for name, changes in invalid_cases:

    test_data = {
        **valid_data,
        **changes
    }

    try:

        create_ground_report(
            client=client,
            disaster_id=disaster_id,
            village_id=village_id,
            **test_data
        )

    except ValueError:

        print(f"{name} rejection: PASSED")

    else:

        raise AssertionError(
            f"{name} was incorrectly accepted"
        )


print("\nALL GROUND REPORT SERVICE TESTS PASSED.")