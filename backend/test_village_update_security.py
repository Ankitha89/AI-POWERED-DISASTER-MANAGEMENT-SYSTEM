from getpass import getpass

from postgrest.exceptions import APIError

from database.supabase_client import (
    get_supabase_client,
    get_authenticated_client,
)

from database.authorization import require_government


VILLAGE_ID = "f7d88d22-f0f5-4892-8aa3-d4e8cd85db6d"

passed = 0


def passed_test(message):

    global passed

    passed += 1

    print(f"PASS: {message}")


print("\nVILLAGE UPDATE SECURITY TESTING\n")


# 1. Authenticate Government user

email = input("Government email: ").strip()
password = getpass("Government password: ")

auth_client = get_supabase_client()

auth = auth_client.auth.sign_in_with_password({
    "email": email,
    "password": password,
})

access_token = auth.session.access_token

require_government(access_token)

client = get_authenticated_client(access_token)

passed_test("Government authentication")


# 2. Retrieve original village record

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

assert original["village_name"] == "TEST Village B"

assert original["disaster_id"] == (
    "900d5fb1-3169-4734-9828-b0aed680c621"
)

assert original["population"] == 600

assert original["affected_population"] == 400

assert original["approved_report_id"] is not None

original_version = original["row_version"]

assert type(original_version) is int
assert original_version >= 1

passed_test("Original village record verified")

print("Original row version:", original_version)


# 3. Test direct modification of protected fields

protected_fields = [
    "affected_population",
    "injured_people",
    "infrastructure_damage",
    "hazard_intensity",
    "severity",
    "approved_report_id",
    "disaster_id",
    "id",
    "created_at",
    "row_version",
]

for field in protected_fields:

    try:

        client.table("affected_villages").update({
            field: original[field]
        }).eq(
            "id", VILLAGE_ID
        ).execute()

    except APIError as error:

        assert error.code == "42501", (
            f"Unexpected error for {field}: {error}"
        )

        passed_test(
            f"Direct update blocked - {field}"
        )

    else:

        raise AssertionError(
            f"SECURITY FAILURE: {field} is directly editable."
        )


# 4. Verify rejected updates changed nothing

assert get_village() == original

passed_test("Rejected updates preserved original record")


# 5. Prepare secure RPC parameters

params = {
    "p_village_id": VILLAGE_ID,
    "p_expected_version": original_version,
    "p_district": original["district"],
    "p_population": original["population"],
    "p_latitude": original["latitude"],
    "p_longitude": original["longitude"],
}


# 6. Test invalid population through secure RPC

try:

    client.rpc(
        "update_affected_village",
        {
            **params,
            "p_population": (
                original["affected_population"] - 1
            )
        }
    ).execute()

except APIError as error:

    assert error.code == "23514", (
        f"Unexpected population error: {error}"
    )

    passed_test("RPC rejected invalid population")

else:

    raise AssertionError(
        "SECURITY FAILURE: Invalid population accepted."
    )


# 7. Verify invalid population did not modify record

assert get_village() == original

passed_test("Invalid population preserved original record")


# 8. Perform authorized basic information update

updated = client.rpc(
    "update_affected_village",
    params
).execute().data

assert updated["id"] == VILLAGE_ID

passed_test("Authorized RPC village update accepted")


# 9. Verify row version increment

assert updated["row_version"] == (
    original_version + 1
)

passed_test("Row version increment verified")


# 10. Verify protected fields remain unchanged

for field in protected_fields:

    if field == "row_version":
        continue

    assert updated[field] == original[field], (
        f"Protected field changed: {field}"
    )

assert updated["village_name"] == (
    original["village_name"]
)

passed_test("Protected fields remain unchanged")


# 11. Test stale version rejection

try:

    client.rpc(
        "update_affected_village",
        {
            **params,
            "p_district": "TEST Stale District"
        }
    ).execute()

except APIError as error:

    assert error.code == "P0001"

    assert error.message == (
        "VILLAGE_VERSION_CONFLICT"
    )

    passed_test("Stale village update rejected")

else:

    raise AssertionError(
        "SECURITY FAILURE: Stale update accepted."
    )


# 12. Verify rejected stale update changed nothing

current = get_village()

assert current == updated

passed_test("Stale update preserved current record")


# 13. Verify approved ground report

report = (
    client.table("ground_reports")
    .select("*")
    .eq("id", current["approved_report_id"])
    .single()
    .execute()
).data

assert report["status"] == "approved"

assert report["village_id"] == VILLAGE_ID

assert report["disaster_id"] == (
    current["disaster_id"]
)

assert report["verified_by"] is not None

assert report["verified_at"] is not None

for field in [
    "affected_population",
    "injured_people",
    "infrastructure_damage",
    "hazard_intensity",
]:

    assert current[field] == report[field], (
        f"Ground report mismatch: {field}"
    )

passed_test("Approved ground report remains consistent")


# 14. Verify original village information

for field, value in original.items():

    if field != "row_version":

        assert current[field] == value, (
            f"Unexpected change: {field}"
        )

passed_test("Original village details preserved")


# 15. Verify final row version

assert current["row_version"] == (
    original_version + 1
)

passed_test("Final row version verified")

print("Final row version:", current["row_version"])


print("\n==========================================")

print(f"All {passed} village update security tests passed.")

print("==========================================")