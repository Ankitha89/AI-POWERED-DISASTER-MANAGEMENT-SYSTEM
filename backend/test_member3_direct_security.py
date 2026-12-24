from getpass import getpass
from uuid import uuid4
from postgrest.exceptions import APIError

from database.supabase_client import (
    get_supabase_client,
    get_authenticated_client,
)
from database.authorization import require_government

email = input("Government email: ").strip()
password = getpass("Government password: ")

auth = get_supabase_client().auth.sign_in_with_password({
    "email": email,
    "password": password,
})

token = auth.session.access_token
require_government(token)
client = get_authenticated_client(token)

disaster_id = None
village_id = None
passed = 0
suffix = uuid4().hex[:8]


def check(message):
    global passed
    passed += 1
    print(f"PASS: {message}")


def get_village():
    return client.table("affected_villages").select(
        "*"
    ).eq("id", village_id).single().execute().data


check("Government authorization")

try:
    disaster = client.table("disasters").insert({
        "name": f"TEST-MEMBER3-SECURITY-{suffix}",
        "disaster_type": "flood",
        "description": "Temporary database security test",
        "severity": "low",
        "location": "Ballari",
        "status": "active",
        "created_by": auth.user.id,
    }).execute().data[0]

    disaster_id = disaster["id"]
    print("Temporary disaster:", disaster_id)

    village = client.table("affected_villages").insert({
        "disaster_id": disaster_id,
        "village_name": f"TEST-SECURITY-{suffix}",
        "district": "Ballari",
        "population": 100,
        "latitude": 15.16,
        "longitude": 76.94,
    }).execute().data[0]

    village_id = village["id"]
    print("Temporary village:", village_id)

    original = get_village()
    check("Temporary village retrieved")

    columns = [
        "id", "disaster_id", "village_name",
        "district", "population", "affected_population",
        "severity", "latitude", "longitude",
        "created_at", "injured_people",
        "infrastructure_damage", "hazard_intensity",
        "approved_report_id", "row_version",
    ]

    for column in columns:
        try:
            client.table("affected_villages").update({
                column: original[column]
            }).eq("id", village_id).execute()

        except APIError as error:
            assert error.code == "42501", str(error)
            check(f"Direct UPDATE blocked - {column}")

        else:
            raise AssertionError(
                f"SECURITY FAILURE: {column} is editable"
            )

    assert get_village() == original
    check("Rejected updates preserved original record")

    params = {
        "p_village_id": village_id,
        "p_expected_version": original["row_version"],
        "p_district": original["district"],
        "p_population": original["population"],
        "p_latitude": original["latitude"],
        "p_longitude": original["longitude"],
    }

    updated = client.rpc(
        "update_affected_village", params
    ).execute().data

    assert updated["id"] == village_id
    check("Secure RPC update successful")

    assert updated["row_version"] == original["row_version"] + 1
    check("Row version increment verified")

    for column in columns:
        if column != "row_version":
            assert updated[column] == original[column]

    check("Original village fields preserved")

    try:
        client.rpc(
            "update_affected_village", params
        ).execute()

    except APIError as error:
        assert error.code == "P0001"
        assert error.message == "VILLAGE_VERSION_CONFLICT"
        check("Stale RPC update rejected")

    else:
        raise AssertionError("Stale update accepted")

    assert get_village() == updated
    check("Rejected stale update changed nothing")

finally:
    print("\nCleaning temporary records...")

    if village_id:
        client.table("affected_villages").delete().eq(
            "id", village_id
        ).eq("disaster_id", disaster_id).execute()

        remaining = client.table("affected_villages").select(
            "id"
        ).eq("id", village_id).execute().data

        assert not remaining, "Village cleanup failed"
        print("Removed village:", village_id)

    if disaster_id:
        for table in [
            "affected_villages",
            "ground_reports",
            "allocation_plans",
        ]:
            remaining = client.table(table).select(
                "id"
            ).eq("disaster_id", disaster_id).limit(1).execute().data

            assert not remaining, f"Dependency found: {table}"

        client.table("disasters").delete().eq(
            "id", disaster_id
        ).eq(
            "name", f"TEST-MEMBER3-SECURITY-{suffix}"
        ).execute()

        remaining = client.table("disasters").select(
            "id"
        ).eq("id", disaster_id).execute().data

        assert not remaining, "Disaster cleanup failed"
        print("Removed disaster:", disaster_id)

    print("Temporary record cleanup completed.")

print(f"\nAll {passed} direct security tests passed.")