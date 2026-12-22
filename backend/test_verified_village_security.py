from getpass import getpass
from postgrest.exceptions import APIError

from database.supabase_client import (
    get_supabase_client,
    get_authenticated_client
)

passed = 0


def passed_test(message):

    global passed

    passed += 1

    print(f"PASS: {message}")


# 1. Government authentication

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

passed_test("Government authentication")


# 2. Retrieve verified test village

disaster_id = "900d5fb1-3169-4734-9828-b0aed680c621"

village_id = "0fbc0b50-9922-4ad4-9816-5c6aa6023d84"


def get_village():

    return (
        client.table("affected_villages")
        .select("*")
        .eq("id", village_id)
        .eq("disaster_id", disaster_id)
        .single()
        .execute()
        .data
    )


village = get_village()

assert village["village_name"] == "TEST Village A"

assert village["approved_report_id"] is not None

assert village["affected_population"] > 0

passed_test("Verified village retrieved")


# 3. Verify row version

original_version = village["row_version"]

assert type(original_version) is int

assert original_version >= 1

passed_test("Valid row version retrieved")

print("Original row version:", original_version)


# 4. Prepare secure RPC parameters

params = {
    "p_village_id": village_id,
    "p_expected_version": original_version,
    "p_district": village["district"],
    "p_population": village["population"],
    "p_latitude": village["latitude"],
    "p_longitude": village["longitude"]
}


# 5. Test invalid population update

try:

    client.rpc(
        "update_affected_village",
        {
            **params,
            "p_population": (
                village["affected_population"] - 1
            )
        }
    ).execute()

except APIError as error:

    assert error.code == "23514", (
        f"Unexpected error: {error}"
    )

    passed_test(
        "Secure RPC blocked invalid population"
    )

else:

    raise AssertionError(
        "SECURITY FAILURE: Invalid population accepted"
    )


# 6. Verify rejected update changed nothing

current = get_village()

assert current == village

passed_test(
    "Rejected update preserved village record"
)

assert current["row_version"] == original_version

passed_test(
    "Rejected update preserved row version"
)


# 7. Confirm linked ground reports exist

reports = (
    client.table("ground_reports")
    .select("id")
    .eq("village_id", village_id)
    .eq("disaster_id", disaster_id)
    .execute()
    .data
)

assert reports

passed_test("Linked ground reports exist")


# 8. Verify approved report reference

assert village["approved_report_id"] in {
    report["id"]
    for report in reports
}

passed_test("Approved report reference is valid")


# 9. Retrieve approved ground report

approved_report = (
    client.table("ground_reports")
    .select("*")
    .eq("id", village["approved_report_id"])
    .single()
    .execute()
    .data
)

assert approved_report["status"] == "approved"

passed_test("Referenced ground report is approved")


# 10. Verify report relationship

assert approved_report["village_id"] == village_id

assert approved_report["disaster_id"] == disaster_id

passed_test("Ground report relationship verified")


# 11. Verify Government verification metadata

assert approved_report["verified_by"] is not None

assert approved_report["verified_at"] is not None

passed_test("Government verification metadata exists")


# 12. Verify assessment consistency

assessment_fields = [
    "affected_population",
    "injured_people",
    "infrastructure_damage",
    "hazard_intensity"
]

for field in assessment_fields:

    assert village[field] == approved_report[field], (
        f"Ground report mismatch: {field}"
    )

passed_test(
    "Village assessment matches approved ground report"
)


# 13. Final database verification

final = get_village()

assert final == village

passed_test("Existing village data unchanged")

print("Final row version:", final["row_version"])


print("\n==========================================")

print(f"All {passed} verified village security tests passed.")

print("==========================================")