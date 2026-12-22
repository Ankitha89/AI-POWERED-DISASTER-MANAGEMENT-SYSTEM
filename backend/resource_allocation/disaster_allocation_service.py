
from database.ai_data_service import get_disaster_ai_data

from resource_allocation.multi_resource_allocation import (
    allocate_multiple_resources
)

from math import isfinite


def allocate_disaster_resources(
    client,
    disaster_id,
    days=1,
    minimum_coverage=0.5
):

    # 1. Validate input parameters

    if type(days) is not int or days <= 0:
        raise ValueError("Days must be a positive integer")

    if (
        type(minimum_coverage) not in (int, float)
        or not isfinite(minimum_coverage)
        or not 0 <= minimum_coverage <= 1
    ):
        raise ValueError(
            "Minimum coverage must be between 0 and 1"
        )

    # 2. Retrieve validated Supabase data

    data = get_disaster_ai_data(
        client,
        disaster_id
    )

    villages = data["villages"]
    inventory = data["inventory"]

    # 3. Prevent duplicate village identifiers

    locations = [
        village["location"]
        for village in villages
    ]

    if len(locations) != len(set(locations)):
        raise ValueError(
            "Duplicate village names detected. "
            "Allocation requires unique village identifiers."
        )

    # 4. Execute existing PuLP optimization

    result = allocate_multiple_resources(
        villages=villages,
        inventory=inventory,
        days=days,
        minimum_coverage=minimum_coverage
    )

    if "error" in result:
        raise ValueError(str(result["error"]))

    # 5. Verify solver status and constraints

    allocations = result["optimized_allocations"]

    requirement_keys = {
        "food": "food_required_meals",
        "water": "water_required_litres",
        "medical": "medical_kits_required"
    }

    for resource, requirement_key in requirement_keys.items():

        allocation = allocations[resource]

        if allocation["solver_status"] != "Optimal":
            raise ValueError(
                f"Optimization failed for {resource}"
            )

        distributed = allocation["allocation"]

        if set(distributed) != set(locations):
            raise ValueError(
                f"Incomplete allocation for {resource}"
            )

        for location, quantity in distributed.items():

            demand = result["village_details"][location][
                "requirements"
            ][requirement_key]

            if type(quantity) is not int or not 0 <= quantity <= demand:
                raise ValueError(
                    f"Invalid allocation for {location}"
                )

            if allocation["unmet_demand"][location] != demand - quantity:
                raise ValueError("Incorrect unmet demand")

        total = sum(distributed.values())

        if total > inventory[resource]:
            raise ValueError(
                f"Allocation exceeds available {resource}"
            )

        if total != allocation["total_allocated"]:
            raise ValueError("Allocation total mismatch")

        if allocation["remaining_resources"] != inventory[resource] - total:
            raise ValueError("Remaining inventory mismatch")

    # 6. Preserve village database identifiers

    village_ids = {
        village["location"]: village["village_id"]
        for village in villages
    }

    # 7. Return complete allocation plan

    return {
        "disaster_id": disaster_id,
        "disaster_name": data["disaster"]["name"],
        "allocation_mode": "pooled_inventory",
        "plan_only": True,
        "requested_minimum_coverage": minimum_coverage,
        "village_ids": village_ids,
        **result
    }
