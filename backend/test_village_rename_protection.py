from getpass import getpass

from postgrest.exceptions import APIError

from database.supabase_client import (
    get_supabase_client,
    get_authenticated_client,
)

from database.authorization import require_government


VILLAGE_ID = "0fbc0b50-9922-4ad4-9816-5c6aa6023d84"

passed = 0


def passed_test(message):

    global passed

    passed += 1

    print(f"PASS: {message}")


# 1. Authenticate Government user

email = input("Government email: ").strip()
password = getpass("Government password: ")

auth_client = get_supabase_client()

auth = auth_client.auth.sign_in_with_password({
    "email": email,
    "password": password,
})

token = auth.session.access_token

require_government(token)

client = get_authenticated_client(token)

passed_test("Government authorization")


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

assert original["disaster_id"] == (
    "900d5fb1-3169-4734-9828-b0aed680c621"
)

original_version = original["row_version"]

assert type(original_version) is int
assert original_version >= 1

passed_test("Original village and version retrieved")


# 3. Test unauthorized village renaming

try:

    client.table("affected_villages").update({
        "village_name": "TEST Renamed Village A"
    }).eq("id", VILLAGE_ID).execute()

except APIError as error:

    if error.code == "23514":

        assert (
            "Village renaming is restricted"
            in error.message
        )

        print("Rename blocked by database trigger")

    elif error.code == "42501":

        print("Rename blocked by database permissions")

    else:

        raise

    passed_test("Direct village renaming rejected")

else:

    raise AssertionError(
        "SECURITY FAILURE: Village renaming was accepted."
    )


# 4. Verify rejected rename changed nothing

assert get_village() == original

passed_test("Rejected rename preserved original record")


# 5. Prepare secure RPC parameters

params = {
    "p_village_id": VILLAGE_ID,
    "p_expected_version": original_version,
    "p_district": original["district"],
    "p_population": original["population"],
    "p_latitude": original["latitude"],
    "p_longitude": original["longitude"],
}


# 6. Test unauthorized rename through RPC

try:

    client.rpc(
        "update_affected_village",
        {
            **params,
            "p_village_name": "TEST Renamed Village A"
        }
    ).execute()

except APIError as error:

    assert error.code == "PGRST202", (
        f"Unexpected RPC error: {error}"
    )

    passed_test("RPC does not accept village rename")

else:

    raise AssertionError(
        "SECURITY FAILURE: RPC accepted rename parameter."
    )


# 7. Verify invalid RPC changed nothing

assert get_village() == original

passed_test("Invalid RPC preserved original record")


# 8. Perform permitted basic information update

updated = client.rpc(
    "update_affected_village",
    params
).execute().data

assert updated["id"] == VILLAGE_ID

passed_test("Secure basic field update successful")


# 9. Verify village identity

assert updated["village_name"] == (
    original["village_name"]
)

assert updated["disaster_id"] == (
    original["disaster_id"]
)

passed_test("Village identity preserved")


# 10. Verify version increment

assert updated["row_version"] == (
    original_version + 1
)

passed_test("Row version increment verified")


# 11. Verify protected assessment fields

protected_fields = [
    "affected_population",
    "injured_people",
    "infrastructure_damage",
    "hazard_intensity",
    "severity",
    "approved_report_id",
]

for field in protected_fields:

    assert updated[field] == original[field], (
        f"Protected field changed: {field}"
    )

passed_test("Protected assessment fields unchanged")


# 12. Final database verification

final = get_village()

for field, value in original.items():

    if field != "row_version":

        assert final[field] == value, (
            f"Unexpected change: {field}"
        )

assert final["row_version"] == (
    original_version + 1
)

passed_test("Original village data preserved")


print("\n==========================================")

print(
    f"All {passed} village rename protection tests passed."
)

print("==========================================")