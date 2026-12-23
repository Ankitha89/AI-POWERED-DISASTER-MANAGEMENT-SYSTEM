from getpass import getpass
from copy import deepcopy

from database.supabase_client import get_supabase_client
from database.authorization import require_government

from database.ground_report_validator import (
    validate_approved_ground_reports
)

# Government authentication

email = input("Government email: ").strip()
password = getpass("Password: ")

supabase = get_supabase_client()

auth = supabase.auth.sign_in_with_password({
    "email": email,
    "password": password
})

client = require_government(auth.session.access_token)

print("Government authentication: PASSED")

# Retrieve test disaster

disaster_id = "900d5fb1-3169-4734-9828-b0aed680c621"

villages = (
    client.table("affected_villages")
    .select("*")
    .eq("disaster_id", disaster_id)
    .execute()
).data

assert len(villages) == 2

village_a = next(
    v for v in villages
    if v["village_name"] == "TEST Village A"
)

village_b = next(
    v for v in villages
    if v["village_name"] == "TEST Village B"
)

print("Village retrieval: PASSED")
# TEST 1: Overall disaster verification

result = validate_approved_ground_reports(
    client,
    disaster_id,
    villages
)

assert result["total_villages"] == 2
assert result["verified_count"] == 2
assert result["blocked_count"] == 0
assert result["allocation_allowed"] is True

print("Disaster verification: PASSED")
print("Verified villages:", result["verified_count"])
print("Blocked villages:", result["blocked_count"])
print("Allocation allowed:", result["allocation_allowed"])


# TEST 2: Approved village

result = validate_approved_ground_reports(
    client,
    disaster_id,
    [village_a]
)

assert result["verified_count"] == 1
assert result["allocation_allowed"] is True

print("Approved village validation: PASSED")
# TEST 3: Simulate unapproved village

unapproved_village = deepcopy(village_b)
unapproved_village["approved_report_id"] = None

result = validate_approved_ground_reports(
    client,
    disaster_id,
    [unapproved_village]
)

assert result["blocked_count"] == 1
assert result["allocation_allowed"] is False

print("Unapproved village blocking: PASSED")

# TEST 4: Simulate manually altered village data

modified_village = deepcopy(village_a)

modified_village["affected_population"] += 10

result = validate_approved_ground_reports(
    client,
    disaster_id,
    [modified_village]
)

assert result["allocation_allowed"] is False

assert (
    result["blocked_villages"][0]["reason"]
    == "Village data differs from approved report"
)

print("Modified village data blocking: PASSED")

# TEST 5: Simulate rejected report reference

modified_village = deepcopy(village_a)

modified_village["approved_report_id"] = (
    "883066a5-c3c1-4298-8a0a-107ae99e8148"
)

result = validate_approved_ground_reports(
    client,
    disaster_id,
    [modified_village]
)

assert result["allocation_allowed"] is False

assert (
    result["blocked_villages"][0]["reason"]
    == "Ground report is not verified"
)

print("Rejected report blocking: PASSED")

# TEST 6: Simulate missing approved report

modified_village = deepcopy(village_a)

modified_village["approved_report_id"] = None

result = validate_approved_ground_reports(
    client,
    disaster_id,
    [modified_village]
)

assert result["allocation_allowed"] is False

print("Missing approved report blocking: PASSED")

# TEST 7: Simulate incorrect severity

modified_village = deepcopy(village_a)

modified_village["severity"] = "low"

result = validate_approved_ground_reports(
    client,
    disaster_id,
    [modified_village]
)

assert result["allocation_allowed"] is False

assert (
    result["blocked_villages"][0]["reason"]
    == "Village severity is inconsistent"
)

print("Incorrect severity blocking: PASSED")

# TEST 8: Empty village list

try:

    validate_approved_ground_reports(
        client,
        disaster_id,
        []
    )

except ValueError:

    print("Empty village list rejection: PASSED")

else:

    raise AssertionError(
        "Empty village list incorrectly accepted"
    )

print("\nALL GROUND REPORT VALIDATOR TESTS PASSED.")