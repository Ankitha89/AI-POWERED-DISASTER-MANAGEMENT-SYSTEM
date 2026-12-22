from getpass import getpass
from uuid import uuid4
from postgrest.exceptions import APIError

from database.supabase_client import (
    get_supabase_client,
    get_authenticated_client
)

email = input("Government email: ").strip()
password = getpass("Government password: ")

supabase = get_supabase_client()

session = supabase.auth.sign_in_with_password({
    "email": email,
    "password": password
}).session

client = get_authenticated_client(
    session.access_token
)

assert client.rpc(
    "is_approved_government"
).execute().data is True

print("\nPASS: Government authentication")

disaster_id = "900d5fb1-3169-4734-9828-b0aed680c621"

test_name = f"TEST Security Village {uuid4().hex[:8]}"

record = {
    "disaster_id": disaster_id,
    "village_name": test_name,
    "district": "Ballari",
    "population": 1000,
    "latitude": 15.1394,
    "longitude": 76.9214
}

protected_fields = [
    "affected_population",
    "injured_people",
    "infrastructure_damage",
    "hazard_intensity",
    "severity",
    "approved_report_id"
]

village_id = None

try:

    # 1. Register a temporary test village

    response = client.table(
        "affected_villages"
    ).insert(record).execute()

    village = response.data[0]
    village_id = village["id"]

    print("PASS: Village registration successful")

    # 2. Verify initial row version

    assert village["row_version"] == 1

    original_version = village["row_version"]

    print("PASS: Initial row version verified")

    # 3. Verify unverified assessment defaults

    for field in protected_fields:

        assert village[field] is None, (
            f"Unexpected default value for {field}"
        )

    print("PASS: Assessment fields remain unverified")

    # 4. Update normal information through secure RPC

    updated = client.rpc(
        "update_affected_village",
        {
            "p_village_id": village_id,
            "p_expected_version": original_version,
            "p_district": "Ballari Test District",
            "p_population": 1200,
            "p_latitude": village["latitude"],
            "p_longitude": village["longitude"]
        }
    ).execute().data

    assert updated["id"] == village_id

    assert updated["population"] == 1200

    assert updated["district"] == (
        "Ballari Test District"
    )

    assert updated["village_name"] == test_name

    assert updated["disaster_id"] == disaster_id

    assert updated["latitude"] == village["latitude"]

    assert updated["longitude"] == village["longitude"]

    print("PASS: Secure RPC village update successful")

    # 5. Verify row version increment

    assert updated["row_version"] == (
        original_version + 1
    )

    print("PASS: Row version increment verified")

    # 6. Verify protected fields remain unchanged

    for field in protected_fields:

        assert updated[field] == village[field]

    print("PASS: Protected assessment fields preserved")

    # 7. Test stale version rejection

    try:

        client.rpc(
            "update_affected_village",
            {
                "p_village_id": village_id,
                "p_expected_version": original_version,
                "p_district": "Stale Update",
                "p_population": 1500,
                "p_latitude": village["latitude"],
                "p_longitude": village["longitude"]
            }
        ).execute()

    except APIError as error:

        assert str(error.code) == "P0001"
        assert error.message == "VILLAGE_VERSION_CONFLICT"

        print("PASS: Stale village update rejected")

    else:

        raise AssertionError(
            "SECURITY FAILURE: Stale update accepted"
        )

    # 8. Test protected INSERT fields

    protected_values = {
        "affected_population": 500,
        "injured_people": 20,
        "infrastructure_damage": 5,
        "hazard_intensity": 6,
        "severity": "high",
        "approved_report_id": None,
        "row_version": 10
    }

    for field, value in protected_values.items():

        invalid_record = {
            **record,
            "village_name": test_name + " " + field,
            field: value
        }

        try:

            result = client.table(
                "affected_villages"
            ).insert(invalid_record).execute()

        except APIError as error:

            if str(error.code) != "42501":
                raise

            print(
                f"PASS: Direct INSERT blocked - {field}"
            )

        else:

            for row in result.data:

                client.table(
                    "affected_villages"
                ).delete().eq(
                    "id", row["id"]
                ).execute()

            raise AssertionError(
                f"SECURITY FAILURE: INSERT allowed for {field}"
            )

    # 9. Verify final village data

    retrieved = client.table(
        "affected_villages"
    ).select("*").eq(
        "id", village_id
    ).single().execute().data

    assert retrieved["id"] == village_id

    assert retrieved["population"] == 1200

    assert retrieved["district"] == (
        "Ballari Test District"
    )

    assert retrieved["row_version"] == (
        original_version + 1
    )

    for field in protected_fields:

        assert retrieved[field] is None

    print("PASS: Village retrieval successful")
    print("PASS: Rejected update did not modify village")

finally:

    # Remove only the temporary test village

    if village_id:

        client.table(
            "affected_villages"
        ).delete().eq(
            "id", village_id
        ).execute()

        remaining = client.table(
            "affected_villages"
        ).select("id").eq(
            "id", village_id
        ).execute().data

        assert not remaining

        print("PASS: Temporary test village deleted")

print("\n==========================================")
print("VILLAGE MANAGEMENT TEST PASSED")
print("==========================================")