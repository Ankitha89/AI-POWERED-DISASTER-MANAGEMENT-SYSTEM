from getpass import getpass
from uuid import uuid4

from app import app

from database.supabase_client import get_supabase_client
from database.authorization import require_government
from database.ai_data_service import get_disaster_ai_data
from database.allocation_storage import get_allocation_history

from resource_allocation.disaster_allocation_service import (
    allocate_disaster_resources
)


# 1. Government authentication

email = input("Government email: ").strip()
password = getpass("Password: ")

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

api = app.test_client()

print("Government authentication: PASSED")


# 2. Test disaster configuration

disaster_id = "900d5fb1-3169-4734-9828-b0aed680c621"

base_url = f"/api/disasters/{disaster_id}"

temporary_village_id = None

test_suffix = uuid4().hex[:10]

temporary_village_name = (
    f"TEST Allocation Enforcement {test_suffix}"
)


# 3. Helper functions

def get_verification():

    response = api.get(
        f"{base_url}/village-verification",
        headers=headers
    )

    assert response.status_code == 200, (
        response.get_json()
    )

    result = response.get_json()

    assert result["status"] == "success"

    return result["data"]


def get_inventory_snapshot():

    return (
        client.table("inventory")
        .select("*")
        .order("id")
        .execute()
    ).data


def get_village_snapshot():

    return (
        client.table("affected_villages")
        .select("*")
        .eq("disaster_id", disaster_id)
        .order("id")
        .execute()
    ).data


def get_history_ids():

    history = get_allocation_history(
        client,
        disaster_id
    )

    return {
        plan["id"] for plan in history
    }


# 4. Verify original database state

original_verification = get_verification()

assert original_verification["total_villages"] == 2

assert original_verification["verified_count"] == 2

assert original_verification["blocked_count"] == 0

assert original_verification[
    "all_ground_reports_verified"
] is True

original_villages = get_village_snapshot()

assert len(original_villages) == 2

assert {
    village["village_name"]
    for village in original_villages
} == {
    "TEST Village A",
    "TEST Village B"
}

inventory_before = get_inventory_snapshot()

print("Original verified village state: PASSED")


# 5. Retrieve previous allocation plan

history_before = get_allocation_history(
    client,
    disaster_id
)

assert history_before, (
    "No previous allocation plans found"
)

previous_plan_id = history_before[0]["id"]

before_ids = {
    plan["id"] for plan in history_before
}

print("Previous allocation plan retrieved: PASSED")


# 6. Verify original allocation functionality

baseline = allocate_disaster_resources(
    client,
    disaster_id,
    days=1,
    minimum_coverage=0.5
)

assert baseline["status"] == (
    "Optimization Completed"
)

assert baseline["plan_only"] is True

assert baseline["available_inventory"] == {
    "food": 3000,
    "water": 3000,
    "medical": 20
}

assert get_history_ids() == before_ids

print("Original allocation functionality: PASSED")


try:

    # TEST 1: Register temporary unverified village

    records = (
        client.table("affected_villages")
        .insert({
            "disaster_id": disaster_id,
            "village_name": temporary_village_name,
            "district": "Ballari",
            "population": 300
        })
        .execute()
    ).data

    assert len(records) == 1

    village = records[0]

    temporary_village_id = village["id"]

    print(
        "Temporary village ID:",
        temporary_village_id
    )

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

    assert village["row_version"] == 1

    print(
        "Temporary unverified village registration: PASSED"
    )


    # TEST 2: Verify partial ground report status

    verification = get_verification()

    assert verification["total_villages"] == 3

    assert verification["verified_count"] == 2

    assert verification["blocked_count"] == 1

    assert verification[
        "all_ground_reports_verified"
    ] is False

    blocked = verification["blocked_villages"][0]

    assert blocked["village_id"] == (
        temporary_village_id
    )

    assert blocked["reason"] == (
        "No approved ground report"
    )

    print("Unverified village detection: PASSED")


    # TEST 3: Direct AI data service blocking

    try:

        get_disaster_ai_data(
            client,
            disaster_id
        )

    except ValueError as error:

        assert (
            "Ground report verification required"
            in str(error)
        )

        assert temporary_village_name in str(error)

        print("AI data service blocking: PASSED")

        print("Reason:", error)

    else:

        raise AssertionError(
            "Unverified village data was accepted"
        )


    # TEST 4: AI data API blocking

    response = api.get(
        f"{base_url}/ai-data",
        headers=headers
    )

    assert response.status_code == 400, (
        response.get_json()
    )

    print("AI data API blocking: PASSED")


    # TEST 5: Resource requirement blocking

    response = api.post(
        f"{base_url}/requirements",
        json={"days": 1},
        headers=headers
    )

    assert response.status_code == 400, (
        response.get_json()
    )

    print("Resource requirement blocking: PASSED")


    # TEST 6: Initial allocation blocking

    response = api.post(
        f"{base_url}/allocate",
        json={
            "days": 1,
            "minimum_coverage": 0.5
        },
        headers=headers
    )

    assert response.status_code == 400, (
        response.get_json()
    )

    print("Initial allocation blocking: PASSED")


    # TEST 7: Dynamic reallocation blocking

    response = api.post(
        f"{base_url}/reallocate",
        json={
            "previous_plan_id": previous_plan_id,
            "minimum_coverage": 0.5
        },
        headers=headers
    )

    assert response.status_code == 400, (
        response.get_json()
    )

    print("Dynamic reallocation blocking: PASSED")


    # TEST 8: Ensure no new allocation plan was saved

    assert get_history_ids() == before_ids, (
        "A blocked request created an allocation plan"
    )

    print("Invalid allocation plan prevention: PASSED")


    # TEST 9: Verify inventory preservation

    assert get_inventory_snapshot() == inventory_before

    print("Actual inventory preservation: PASSED")


    # TEST 10: Verify original village data unchanged

    current_villages = get_village_snapshot()

    existing_villages = [
        village
        for village in current_villages
        if village["id"] != temporary_village_id
    ]

    assert existing_villages == original_villages

    print("Original village assessment preservation: PASSED")


finally:

    # 7. Safely remove temporary test village

    print("\nCLEANUP")

    if temporary_village_id:

        reports = (
            client.table("ground_reports")
            .select("id")
            .eq("village_id", temporary_village_id)
            .execute()
        ).data

        assert not reports, (
            "Temporary village has ground reports. "
            "Manual cleanup inspection required."
        )

        (
            client.table("affected_villages")
            .delete()
            .eq("id", temporary_village_id)
            .eq("disaster_id", disaster_id)
            .eq("village_name", temporary_village_name)
            .eq("row_version", 1)
            .is_("approved_report_id", "null")
            .execute()
        )

        remaining = (
            client.table("affected_villages")
            .select("id")
            .eq("id", temporary_village_id)
            .execute()
        ).data

        assert not remaining, (
            "Temporary village cleanup failed. "
            f"Village ID: {temporary_village_id}"
        )

        print("Temporary village cleanup: PASSED")


# TEST 11: Verify original database state restored

restored = get_verification()

assert restored["total_villages"] == 2

assert restored["verified_count"] == 2

assert restored["blocked_count"] == 0

assert restored[
    "all_ground_reports_verified"
] is True

assert get_village_snapshot() == original_villages

assert get_inventory_snapshot() == inventory_before

assert get_history_ids() == before_ids

print("Original database state restored: PASSED")


# TEST 12: Verify allocation recovery

restored_plan = allocate_disaster_resources(
    client,
    disaster_id,
    days=1,
    minimum_coverage=0.5
)

assert restored_plan["status"] == (
    "Optimization Completed"
)

assert restored_plan["plan_only"] is True

assert restored_plan["available_inventory"] == (
    baseline["available_inventory"]
)

expected_allocations = {
    "food": 3000,
    "water": 3000,
    "medical": 9
}

expected_shortages = {
    "food": 750,
    "water": 750,
    "medical": 0
}

for resource, quantity in expected_allocations.items():

    allocation = restored_plan[
        "optimized_allocations"
    ][resource]

    assert allocation["solver_status"] == "Optimal"

    assert allocation["total_allocated"] == quantity

    assert sum(
        allocation["unmet_demand"].values()
    ) == expected_shortages[resource]

assert get_history_ids() == before_ids

assert get_inventory_snapshot() == inventory_before

print("Allocation recovery: PASSED")

print("\n" + "=" * 60)

print("ALL 12 ALLOCATION ENFORCEMENT TESTS PASSED")

print("=" * 60)