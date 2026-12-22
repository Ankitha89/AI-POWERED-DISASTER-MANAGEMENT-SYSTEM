import requests

from getpass import getpass
from uuid import uuid4

from database.supabase_client import (
    get_supabase_client,
    get_authenticated_client
)

from database.authorization import require_government


BASE_URL = "http://127.0.0.1:5001/api"

DISASTER_ID = "900d5fb1-3169-4734-9828-b0aed680c621"


# Government authentication

email = input("Government email: ").strip()

password = getpass("Government password: ")

supabase = get_supabase_client()

auth = supabase.auth.sign_in_with_password({
    "email": email,
    "password": password
})

del password

assert auth.session is not None

token = auth.session.access_token

client = require_government(token)

headers = {
    "Authorization": f"Bearer {token}"
}

print("\nGovernment authentication successful.")


temporary_village_id = None

temporary_disaster_id = None

test_suffix = uuid4().hex[:10]


def get_verification(disaster_id):

    response = requests.get(
        f"{BASE_URL}/disasters/"
        f"{disaster_id}/village-verification",
        headers=headers,
        timeout=60
    )

    assert response.status_code == 200, response.text

    result = response.json()

    assert result["status"] == "success"

    return result["data"]


try:

    # TEST 1: Original verification status

    print("\nTEST 1: Original verification status")

    original = get_verification(DISASTER_ID)

    assert original["total_villages"] == 2

    assert original["verified_count"] == 2

    assert original["blocked_count"] == 0

    print("PASSED: Both original villages verified.")


    # TEST 2: Register temporary unverified village

    print("\nTEST 2: Register unverified village")

    village = (
        client.table("affected_villages")
        .insert({
            "disaster_id": DISASTER_ID,
            "village_name": (
                f"TEST Verification Village {test_suffix}"
            ),
            "district": "Ballari",
            "population": 500
        })
        .execute()
    ).data[0]

    temporary_village_id = village["id"]

    protected_fields = [
        "affected_population",
        "injured_people",
        "infrastructure_damage",
        "hazard_intensity",
        "severity",
        "approved_report_id"
    ]

    for field in protected_fields:

        assert village[field] is None

    print("PASSED: Temporary village registered.")

    print("PASSED: Assessment fields remain unavailable.")


    # TEST 3: Partially verified disaster

    print("\nTEST 3: Partial verification")

    result = get_verification(DISASTER_ID)

    assert result["total_villages"] == 3

    assert result["verified_count"] == 2

    assert result["blocked_count"] == 1

    assert result["all_ground_reports_verified"] is False

    blocked = result["blocked_villages"][0]

    assert blocked["village_id"] == temporary_village_id

    assert blocked["reason"] == "No approved ground report"

    print("PASSED: Unverified village correctly identified.")


    # TEST 4: Existing severity scores preserved

    print("\nTEST 4: Existing severity scores")

    original_scores = {
        village["village_id"]: (
            village["severity"],
            village["severity_score"]
        )
        for village in original["verified_villages"]
    }

    current_scores = {
        village["village_id"]: (
            village["severity"],
            village["severity_score"]
        )
        for village in result["verified_villages"]
    }

    assert original_scores == current_scores

    print("PASSED: Existing severity scores unchanged.")


    # TEST 5: Allocation protection

    print("\nTEST 5: Allocation protection")

    response = requests.post(
        f"{BASE_URL}/disasters/"
        f"{DISASTER_ID}/allocate",
        headers=headers,
        json={
            "days": 1,
            "minimum_coverage": 0.5
        },
        timeout=60
    )

    assert response.status_code == 400, response.text

    print("PASSED: Allocation blocked for unverified village.")


    # TEST 6: Empty disaster

    print("\nTEST 6: Empty disaster verification")

    disaster = (
        client.table("disasters")
        .insert({
            "name": (
                f"TEST Empty Verification {test_suffix}"
            ),
            "disaster_type": "flood",
            "description": "Temporary verification API test",
            "location": "Ballari",
            "severity": "low",
            "status": "active"
        })
        .execute()
    ).data[0]

    temporary_disaster_id = disaster["id"]

    empty = get_verification(temporary_disaster_id)

    assert empty["total_villages"] == 0

    assert empty["verified_count"] == 0

    assert empty["blocked_count"] == 0

    assert empty["verified_villages"] == []

    assert empty["blocked_villages"] == []

    assert empty["all_ground_reports_verified"] is False

    assert empty["verification_only"] is True

    assert empty["allocation_readiness_checked"] is False

    print("PASSED: Empty disaster handled correctly.")


finally:

    # Remove only temporary test records

    print("\nCLEANUP")

    if temporary_village_id:

        (
            client.table("affected_villages")
            .delete()
            .eq("id", temporary_village_id)
            .eq("disaster_id", DISASTER_ID)
            .execute()
        )

        remaining = (
            client.table("affected_villages")
            .select("id")
            .eq("id", temporary_village_id)
            .execute()
        ).data

        assert not remaining

        print("Temporary village removed.")


    if temporary_disaster_id:

        (
            client.table("disasters")
            .delete()
            .eq("id", temporary_disaster_id)
            .execute()
        )

        remaining = (
            client.table("disasters")
            .select("id")
            .eq("id", temporary_disaster_id)
            .execute()
        ).data

        assert not remaining

        print("Temporary disaster removed.")


# TEST 7: Original database state restored

print("\nTEST 7: Original database state")

restored = get_verification(DISASTER_ID)

assert restored["total_villages"] == 2

assert restored["verified_count"] == 2

assert restored["blocked_count"] == 0

assert restored["all_ground_reports_verified"] is True

print("PASSED: Original verification state restored.")

print("\n" + "=" * 60)

print("ALL 7 VERIFICATION EDGE CASE TESTS PASSED")

print("=" * 60)