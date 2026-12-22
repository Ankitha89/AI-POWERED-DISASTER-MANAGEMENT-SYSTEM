from getpass import getpass
from uuid import uuid4

from postgrest.exceptions import APIError

from database.supabase_client import (
    get_supabase_client,
    get_authenticated_client,
)

from database.authorization import require_government


passed = 0
created_disasters = []
created_villages = []

test_suffix = uuid4().hex[:8]


def passed_test(message):
    global passed
    passed += 1
    print(f"PASS: {message}")


# Government authentication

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


def create_test_disaster(status):

    result = (
        client.table("disasters")
        .insert({
            "name": f"TEST Registration {status} {test_suffix}",
            "disaster_type": "flood",
            "description": "Temporary registration security test",
            "severity": "low",
            "location": "Ballari",
            "status": status,
            "created_by": auth.user.id,
        })
        .execute()
        .data
    )

    disaster_id = result[0]["id"]

    created_disasters.append(disaster_id)

    return disaster_id


def register_test_village(disaster_id, name):

    result = (
        client.table("affected_villages")
        .insert({
            "disaster_id": disaster_id,
            "village_name": name,
            "district": "Ballari",
            "population": 100,
            "latitude": 15.16,
            "longitude": 76.94,
        })
        .execute()
        .data
    )

    village = result[0]

    created_villages.append(village["id"])

    return village


def expect_rejection(
    disaster_id,
    name,
    expected_code,
    expected_message,
):

    try:

        register_test_village(disaster_id, name)

    except APIError as error:

        assert error.code == expected_code, (
            f"Unexpected error code: {error.code}"
        )

        assert expected_message in error.message, (
            f"Unexpected message: {error.message}"
        )

        passed_test(f"{name} rejected correctly")

    else:

        raise AssertionError(
            f"SECURITY FAILURE: {name} was accepted."
        )


try:

    # Test active disaster

    active_id = create_test_disaster("active")

    village = register_test_village(
        active_id,
        "TEST Active Registration"
    )

    assert village["disaster_id"] == active_id

    passed_test("Active disaster registration permitted")


    # Verify protected assessment fields

    protected_fields = [
        "affected_population",
        "injured_people",
        "infrastructure_damage",
        "hazard_intensity",
        "severity",
        "approved_report_id",
    ]

    for field in protected_fields:

        assert village[field] is None, (
            f"Unexpected protected value: {field}"
        )

    passed_test("Protected assessment fields remain NULL")


    # Test resolved disaster

    resolved_id = create_test_disaster("resolved")

    expect_rejection(
        resolved_id,
        "TEST Resolved Registration",
        "23514",
        "Villages can only be registered for active disasters.",
    )


    # Test closed disaster

    closed_id = create_test_disaster("closed")

    expect_rejection(
        closed_id,
        "TEST Closed Registration",
        "23514",
        "Villages can only be registered for active disasters.",
    )


    # Test missing disaster ID

    expect_rejection(
        None,
        "TEST Missing Disaster",
        "23514",
        "An associated disaster is required.",
    )


    # Test nonexistent disaster

    expect_rejection(
        str(uuid4()),
        "TEST Nonexistent Disaster",
        "23503",
        "The selected disaster does not exist.",
    )


finally:

    # Clean up temporary test records only

    print("\nCleaning up temporary test records...")

    cleanup_errors = []

    for village_id in created_villages:

        try:

            client.table("affected_villages").delete().eq(
                "id", village_id
            ).execute()

            remaining = (
                client.table("affected_villages")
                .select("id")
                .eq("id", village_id)
                .execute()
                .data
            )

            if remaining:
                raise RuntimeError("Village still exists")

            print(f"Removed test village: {village_id}")

        except Exception as error:

            cleanup_errors.append(str(error))
            print(f"Cleanup failed for village: {village_id}")
            print(error)


    if not cleanup_errors:

        for disaster_id in created_disasters:

            try:

                client.table("disasters").delete().eq(
                    "id", disaster_id
                ).execute()

                remaining = (
                    client.table("disasters")
                    .select("id")
                    .eq("id", disaster_id)
                    .execute()
                    .data
                )

                if remaining:
                    raise RuntimeError("Disaster still exists")

                print(f"Removed test disaster: {disaster_id}")

            except Exception as error:

                cleanup_errors.append(str(error))
                print(f"Cleanup failed for disaster: {disaster_id}")
                print(error)

    if cleanup_errors:

        raise RuntimeError(
            "Temporary record cleanup incomplete. "
            "Manual verification required."
        )

    print("Temporary record cleanup completed.")


print(f"\nAll {passed} registration security tests passed.")