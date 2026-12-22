from getpass import getpass

from postgrest.exceptions import APIError

from database.supabase_client import (
    get_supabase_client,
    get_authenticated_client,
)

from database.authorization import require_government


VILLAGE_ID = "0fbc0b50-9922-4ad4-9816-5c6aa6023d84"

DISASTER_ID = "900d5fb1-3169-4734-9828-b0aed680c621"

passed = 0


def passed_test(message):

    global passed

    passed += 1

    print(f"PASS: {message}")


print("\nDIRECT VILLAGE UPDATE REVOCATION TEST\n")


# 1. Government authentication

email = input("Government email: ").strip()
password = getpass("Government password: ")

auth_client = get_supabase_client()

session = auth_client.auth.sign_in_with_password({
    "email": email,
    "password": password,
}).session

token = session.access_token

require_government(token)

client = get_authenticated_client(token)

passed_test("Government authentication")


# 2. Retrieve original village

def get_village():

    return (
        client.table("affected_villages")
        .select("*")
        .eq("id", VILLAGE_ID)
        .single()
        .execute()
        .data
    )


original = get_village()

assert original["village_name"] == "TEST Village A"

assert original["disaster_id"] == DISASTER_ID

original_version = original["row_version"]

assert type(original_version) is int
assert original_version >= 1

passed_test("Original village retrieved")

print("Original row version:", original_version)


# 3. All village columns

columns = [
    "id",
    "disaster_id",
    "village_name",
    "district",
    "population",
    "affected_population",
    "severity",
    "latitude",
    "longitude",
    "created_at",
    "injured_people",
    "infrastructure_damage",
    "hazard_intensity",
    "approved_report_id",
    "row_version",
]


# 4. Test direct UPDATE rejection for every column

for column in columns:

    try:

        client.table("affected_villages").update({
            column: original[column]
        }).eq(
            "id", VILLAGE_ID
        ).execute()

    except APIError as error:

        assert error.code == "42501", (
            f"Unexpected error for {column}: {error}"
        )

        passed_test(
            f"Direct UPDATE blocked - {column}"
        )

    else:

        raise AssertionError(
            f"SECURITY FAILURE: {column} is directly editable"
        )


# 5. Verify rejected updates changed nothing

assert get_village() == original

passed_test("All rejected updates preserved original record")


# 6. Prepare secure RPC parameters

params = {
    "p_village_id": VILLAGE_ID,
    "p_expected_version": original_version,
    "p_district": original["district"],
    "p_population": original["population"],
    "p_latitude": original["latitude"],
    "p_longitude": original["longitude"],
}


# 7. Test authorized RPC update

updated = client.rpc(
    "update_affected_village",
    params
).execute().data

assert updated["id"] == VILLAGE_ID

passed_test("Secure RPC update remains functional")


# 8. Verify row version increment

assert updated["row_version"] == (
    original_version + 1
)

passed_test("RPC row version increment verified")


# 9. Verify protected and basic fields

for column in columns:

    if column == "row_version":
        continue

    assert updated[column] == original[column], (
        f"Unexpected change: {column}"
    )

passed_test("Original village fields preserved")


# 10. Test stale RPC rejection

try:

    client.rpc(
        "update_affected_village",
        params
    ).execute()

except APIError as error:

    assert error.code == "P0001"

    assert error.message == (
        "VILLAGE_VERSION_CONFLICT"
    )

    passed_test("Stale RPC update rejected")

else:

    raise AssertionError(
        "SECURITY FAILURE: Stale update accepted"
    )


# 11. Final database verification

final = get_village()

assert final == updated

passed_test("Rejected stale update changed nothing")

assert final["row_version"] == (
    original_version + 1
)

passed_test("Final row version verified")

print("Final row version:", final["row_version"])


print("\n" + "=" * 60)

print(f"All {passed} direct UPDATE revocation tests passed.")

print("=" * 60)