from getpass import getpass
from uuid import uuid4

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


# 2. Retrieve existing village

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

original_version = original["row_version"]

assert isinstance(original_version, int)
assert original_version >= 1

passed_test("Existing village and version retrieved")

print(f"Original version: {original_version}")


# 3. Prepare valid RPC parameters

params = {
    "p_village_id": VILLAGE_ID,
    "p_expected_version": original_version,
    "p_district": original["district"],
    "p_population": original["population"],
    "p_latitude": original["latitude"],
    "p_longitude": original["longitude"],
}


def call_rpc(overrides=None):

    payload = {
        **params,
        **(overrides or {}),
    }

    return (
        client.rpc(
            "update_affected_village",
            payload
        )
        .execute()
        .data
    )


def expect_error(
    name,
    overrides,
    expected_code,
    expected_message=None
):

    try:

        call_rpc(overrides)

    except APIError as error:

        assert error.code == expected_code, (
            f"Unexpected error: {error}"
        )

        if expected_message:

            assert expected_message in error.message, (
                f"Unexpected message: {error.message}"
            )

        passed_test(name)

    else:

        raise AssertionError(
            f"SECURITY FAILURE: {name}"
        )


# 4. Test invalid expected versions

expect_error(
    "Zero version rejected",
    {"p_expected_version": 0},
    "22023"
)

expect_error(
    "Negative version rejected",
    {"p_expected_version": -1},
    "22023"
)

expect_error(
    "Missing version rejected",
    {"p_expected_version": None},
    "22023"
)


# 5. Test invalid village IDs

expect_error(
    "Missing village ID rejected",
    {"p_village_id": None},
    "22023"
)

expect_error(
    "Nonexistent village rejected",
    {"p_village_id": str(uuid4())},
    "P0002"
)


# 6. Test invalid population

expect_error(
    "Negative population rejected",
    {"p_population": -1},
    "22023"
)

assert original["affected_population"] > 0

expect_error(
    "Population below affected count rejected",
    {
        "p_population":
            original["affected_population"] - 1
    },
    "23514"
)


# 7. Test invalid coordinates

expect_error(
    "Incomplete coordinate pair rejected",
    {
        "p_latitude": None,
        "p_longitude": 76.92,
    },
    "22023"
)

expect_error(
    "Invalid latitude rejected",
    {
        "p_latitude": 100,
        "p_longitude": 76.92,
    },
    "22023"
)

expect_error(
    "Invalid longitude rejected",
    {
        "p_latitude": 15.13,
        "p_longitude": 200,
    },
    "22023"
)


# 8. Test invalid district

expect_error(
    "Oversized district name rejected",
    {"p_district": "A" * 151},
    "22023"
)


# 9. Verify failed requests changed nothing

assert get_village() == original

passed_test("Rejected requests preserved original record")


# 10. Perform successful RPC update

updated = call_rpc()

assert updated["id"] == VILLAGE_ID

assert updated["row_version"] == original_version + 1

passed_test("Valid RPC update succeeded")

passed_test("Row version automatically incremented")

print(f"Updated version: {updated['row_version']}")


# 11. Attempt update using outdated version

expect_error(
    "Outdated village update rejected",
    {
        "p_expected_version": original_version,
        "p_population": original["population"] + 100,
    },
    "P0001",
    "VILLAGE_VERSION_CONFLICT"
)


# 12. Verify protected fields

protected_fields = [
    "id",
    "disaster_id",
    "village_name",
    "affected_population",
    "injured_people",
    "infrastructure_damage",
    "hazard_intensity",
    "severity",
    "approved_report_id",
    "created_at",
]

for field in protected_fields:

    assert updated[field] == original[field], (
        f"Protected field changed: {field}"
    )

passed_test("Protected assessment fields unchanged")


# 13. Verify final database state

final = get_village()

for field, value in original.items():

    if field != "row_version":

        assert final[field] == value, (
            f"Unexpected change: {field}"
        )

assert final["row_version"] == original_version + 1

passed_test("Original village data preserved")

passed_test("Outdated request did not increment version")


print(f"\nAll {passed} village update RPC tests passed.")