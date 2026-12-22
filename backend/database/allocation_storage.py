from uuid import UUID
from math import isfinite

from database.supabase_client import (
    get_trusted_backend_client
)


def validate_uuid(value):
    return str(UUID(str(value)))


def get_allocation_plan(client, plan_id):

    plan_id = validate_uuid(plan_id)

    response = client.table(
        "allocation_plans"
    ).select(
        "*"
    ).eq(
        "id", plan_id
    ).execute()

    if not response.data:
        raise ValueError("Allocation plan not found")

    return response.data[0]


def get_allocation_history(client, disaster_id):

    disaster_id = validate_uuid(disaster_id)

    response = client.table(
        "allocation_plans"
    ).select(
        "*"
    ).eq(
        "disaster_id", disaster_id
    ).order(
        "created_at", desc=True
    ).order(
        "id", desc=True
    ).execute()

    return response.data


def save_allocation_plan(
    client,
    disaster_id,
    allocation_result,
    days=1,
    minimum_coverage=0.5,
    previous_plan_id=None
):

    # 1. Verify Government authorization

    approved = client.rpc(
        "is_approved_government"
    ).execute().data

    if approved is not True:
        raise PermissionError(
            "Government authorization required"
        )

    # 2. Retrieve authenticated Government identity

    # Query the database using the authenticated
    # PostgREST client rather than the trusted client.

    user_id_response = client.rpc(
        "allocation_actor_id"
    ).execute()

    if not user_id_response.data:
        raise PermissionError(
            "Authenticated Government identity required"
        )

    government_id = validate_uuid(
        user_id_response.data
    )

    # 3. Validate disaster ID

    disaster_id = validate_uuid(disaster_id)

    # 4. Validate planning duration

    if type(days) is not int or days <= 0:
        raise ValueError("Invalid planning duration")

    # 5. Validate minimum coverage

    if (
        type(minimum_coverage) not in (int, float)
        or not isfinite(minimum_coverage)
        or not 0 <= minimum_coverage <= 1
    ):
        raise ValueError("Invalid minimum coverage")

    # 6. Validate allocation result

    if not isinstance(allocation_result, dict):
        raise ValueError("Invalid allocation result")

    if allocation_result.get("disaster_id") != disaster_id:
        raise ValueError("Disaster ID mismatch")

    if allocation_result.get("plan_only") is not True:
        raise ValueError("Invalid allocation plan")

    if allocation_result.get("days") != days:
        raise ValueError("Planning duration mismatch")

    if allocation_result.get(
        "requested_minimum_coverage"
    ) != minimum_coverage:
        raise ValueError("Minimum coverage mismatch")

    # 7. Validate optimized allocations

    allocations = allocation_result.get(
        "optimized_allocations"
    )

    if not isinstance(allocations, dict):
        raise ValueError("Optimized allocations missing")

    for resource in ["food", "water", "medical"]:

        if resource not in allocations:
            raise ValueError(
                f"Missing allocation for {resource}"
            )

        if not isinstance(allocations[resource], dict):
            raise ValueError(
                f"Invalid allocation for {resource}"
            )

        if allocations[resource].get(
            "solver_status"
        ) != "Optimal":
            raise ValueError(
                f"Invalid solver result for {resource}"
            )

    # 8. Validate previous allocation plan

    plan_type = "initial"

    if previous_plan_id is not None:

        previous_plan_id = validate_uuid(
            previous_plan_id
        )

        previous_plan = get_allocation_plan(
            client, previous_plan_id
        )

        if previous_plan["disaster_id"] != disaster_id:
            raise ValueError(
                "Previous plan belongs to another disaster"
            )

        plan_type = "reallocation"

    # 9. Prepare database record

    record = {
        "disaster_id": disaster_id,
        "previous_plan_id": previous_plan_id,
        "plan_type": plan_type,
        "days": days,
        "minimum_coverage": minimum_coverage,
        "allocation_result": allocation_result,
        "created_by": government_id
    }

    # 10. Initialize trusted backend client

    trusted_client = get_trusted_backend_client()

    # 11. Save validated allocation plan

    response = trusted_client.table(
        "allocation_plans"
    ).insert(record).execute()

    if not response.data:
        raise ValueError("Allocation plan was not saved")

    return response.data[0]