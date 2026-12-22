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

assert original["village_name"] == "TEST Village A"

assert original["disaster_id"] == (
    "900d5fb1-3169-4734-9828-b0aed680c621"
)

original_version = original["row_version"]

assert type(original_version) is int
assert original_version >= 1

passed_test("Village version is readable")

print(f"Initial version: {original_version}")


# 3. Attempt unauthorized version modification

try:

    client.table("affected_villages").update({
        "row_version": original_version
    }).eq(
        "id", VILLAGE_ID
    ).execute()

except APIError as error:

    assert error.code == "42501", (
        f"Unexpected error: {error}"
    )

    passed_test(
        "Direct version modification rejected"
    )

else:

    raise AssertionError(
        "SECURITY FAILURE: Direct version update permitted."
    )


# 4. Verify rejected update changed nothing

current = get_village()

assert current == original

passed_test(
    "Rejected update preserved original record"
)

assert current["row_version"] == original_version

passed_test(
    "Rejected update did not increment version"
)


# 5. Prepare secure RPC parameters

params = {
    "p_village_id": VILLAGE_ID,
    "p_expected_version": original_version,
    "p_district": original["district"],
    "p_population": original["population"],
    "p_latitude": original["latitude"],
    "p_longitude": original["longitude"],
}


# 6. Perform permitted update through secure RPC

updated = client.rpc(
    "update_affected_village",
    params
).execute().data

assert isinstance(updated, dict)

assert updated["id"] == VILLAGE_ID

passed_test("Secure RPC update successful")


# 7. Verify automatic version increment

assert updated["row_version"] == (
    original_version + 1
)

passed_test(
    "Secure RPC automatically increments version"
)

print(f"Updated version: {updated['row_version']}")


# 8. Verify protected assessment fields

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


# 9. Attempt stale version update

try:

    client.rpc(
        "update_affected_village",
        {
            **params,
            "p_district": "TEST Stale Update"
        }
    ).execute()

except APIError as error:

    assert error.code == "P0001", (
        f"Unexpected error: {error}"
    )

    assert error.message == (
        "VILLAGE_VERSION_CONFLICT"
    )

    passed_test("Stale version update rejected")

else:

    raise AssertionError(
        "SECURITY FAILURE: Stale update accepted."
    )


# 10. Verify stale request changed nothing

after_stale = get_village()

assert after_stale == updated

passed_test(
    "Stale update did not modify village"
)

assert after_stale["row_version"] == (
    original_version + 1
)

passed_test(
    "Stale update did not increment version"
)


# 11. Verify final village details

final = get_village()

for field, value in original.items():

    if field != "row_version":

        assert final[field] == value, (
            f"Unexpected change: {field}"
        )

passed_test(
    "Original village details preserved"
)

assert final["row_version"] == (
    original_version + 1
)

passed_test("Final row version verified")


print("\n==========================================")

print(f"All {passed} version tracking tests passed.")

print("==========================================")