import requests

from getpass import getpass

from database.supabase_client import (
    get_supabase_client,
    get_authenticated_client,
)


BASE_URL = "http://127.0.0.1:5001/api"

DISASTER_ID = "900d5fb1-3169-4734-9828-b0aed680c621"

VILLAGE_ID = "0d3cc33d-8e70-490d-9601-f16256e4fb55"


# Government authentication

email = input("Government email: ").strip()

password = getpass("Government password: ")

auth_client = get_supabase_client()

auth = auth_client.auth.sign_in_with_password({
    "email": email,
    "password": password
})

del password

token = auth.session.access_token

client = get_authenticated_client(token)

headers = {
    "Authorization": f"Bearer {token}",
    "Content-Type": "application/json"
}


# TEST 1: Confirm actual database registration

village = (
    client.table("affected_villages")
    .select("*")
    .eq("id", VILLAGE_ID)
    .single()
    .execute()
    .data
)

assert village["disaster_id"] == DISASTER_ID

assert village["village_name"] == "TEST Registration Village"

assert village["population"] == 500

print("PASSED: Website village exists in Supabase")


# TEST 2: Confirm protected fields remain NULL

protected_fields = [
    "affected_population",
    "injured_people",
    "infrastructure_damage",
    "hazard_intensity",
    "severity",
    "approved_report_id"
]

for field in protected_fields:

    assert village[field] is None, (
        f"Protected field modified: {field}"
    )

print("PASSED: All protected fields remain NULL")


# TEST 3: Verify backend ground report status

response = requests.get(
    f"{BASE_URL}/disasters/{DISASTER_ID}/village-verification",
    headers=headers,
    timeout=30
)

assert response.status_code == 200, response.text

verification = response.json()["data"]

assert verification["total_villages"] == 3

assert verification["verified_count"] == 2

assert verification["blocked_count"] == 1

assert verification["all_ground_reports_verified"] is False

print("PASSED: Backend detects one unverified village")


# TEST 4: Verify the correct village is blocked

blocked_village = next(
    (
        item
        for item in verification["blocked_villages"]
        if item["village_id"] == VILLAGE_ID
    ),
    None
)

assert blocked_village is not None

assert blocked_village["reason"] == "No approved ground report"

print("PASSED: New village requires ground report approval")


# TEST 5: Verify existing severity scores

verified = {
    item["village_name"]: item
    for item in verification["verified_villages"]
}

assert verified["TEST Village A"]["severity"] == "Critical"

assert verified["TEST Village B"]["severity"] == "Moderate"

assert abs(
    verified["TEST Village A"]["severity_score"] - 8.12
) < 0.001

assert abs(
    verified["TEST Village B"]["severity_score"] - 3.95
) < 0.001

print("PASSED: Existing severity assessments unchanged")


# Record existing allocation plan IDs

def get_plan_ids():

    result = (
        client.table("allocation_plans")
        .select("id")
        .eq("disaster_id", DISASTER_ID)
        .execute()
        .data
    )

    return {item["id"] for item in result}


previous_plans = get_plan_ids()


# TEST 6: AI data must be blocked

response = requests.get(
    f"{BASE_URL}/disasters/{DISASTER_ID}/ai-data",
    headers=headers,
    timeout=30
)

assert response.status_code == 400, response.text

print("PASSED: AI allocation data blocked")


# TEST 7: Resource calculation must be blocked

response = requests.post(
    f"{BASE_URL}/disasters/{DISASTER_ID}/requirements",
    headers=headers,
    json={"days": 1},
    timeout=30
)

assert response.status_code == 400, response.text

print("PASSED: Resource requirement calculation blocked")


# TEST 8: Resource allocation must be blocked

response = requests.post(
    f"{BASE_URL}/disasters/{DISASTER_ID}/allocate",
    headers=headers,
    json={
        "days": 1,
        "minimum_coverage": 0.5
    },
    timeout=30
)

assert response.status_code == 400, response.text

print("PASSED: Resource allocation blocked")


# TEST 9: No allocation plan should be created

current_plans = get_plan_ids()

assert current_plans == previous_plans

print("PASSED: No unauthorized allocation plan created")


print("\n" + "=" * 60)

print("ALL 9 WEBSITE VILLAGE SECURITY TESTS PASSED")

print("=" * 60)