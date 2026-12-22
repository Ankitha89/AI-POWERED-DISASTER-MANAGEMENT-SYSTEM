
from database.ai_data_service import get_disaster_ai_data

from resource_allocation.dynamic_reallocation import (
    dynamic_reallocate
)

from math import isfinite


def reallocate_disaster_resources(
    client,
    disaster_id,
    previous_result,
    days=1,
    minimum_coverage=0.5
):

    # 1. Validate previous allocation

    if not isinstance(previous_result, dict):
        raise ValueError("Invalid previous allocation")

    if previous_result.get("disaster_id") != disaster_id:
        raise ValueError("Disaster ID mismatch")

    if previous_result.get("plan_only") is not True:
        raise ValueError("Previous allocation must be a plan")

    if "optimized_allocations" not in previous_result:
        raise ValueError("Previous allocation is missing")

    if previous_result.get("days") != days:
        raise ValueError("Planning duration mismatch")

    # 2. Validate parameters

    if type(days) is not int or days <= 0:
        raise ValueError("Days must be a positive integer")

    if (
        type(minimum_coverage) not in (int, float)
        or not isfinite(minimum_coverage)
        or not 0 <= minimum_coverage <= 1
    ):
        raise ValueError("Invalid minimum coverage")

    # 3. Retrieve latest Supabase records

    data = get_disaster_ai_data(
        client,
        disaster_id
    )

    updated_villages = data["villages"]
    updated_inventory = data["inventory"]

    # 4. Validate village identifiers

    village_ids = {
        village["location"]: village["village_id"]
        for village in updated_villages
    }

    if len(village_ids) != len(updated_villages):
        raise ValueError("Duplicate village names detected")

    if village_ids != previous_result.get("village_ids"):
        raise ValueError(
            "Village identifiers changed. "
            "Generate a new initial allocation plan."
        )

    # 5. Execute existing dynamic reallocation

    result = dynamic_reallocate(
        previous_result=previous_result,
        updated_villages=updated_villages,
        updated_inventory=updated_inventory,
        days=days,
        minimum_coverage=minimum_coverage
    )

    if "error" in result:
        raise ValueError(str(result["error"]))

    # 6. Validate updated allocation

    updated_plan = result["updated_allocation_plan"]

    requirement_keys = {
        "food": "food_required_meals",
        "water": "water_required_litres",
        "medical": "medical_kits_required"
    }

    for resource, requirement_key in requirement_keys.items():

        allocation = updated_plan[
            "optimized_allocations"
        ][resource]

        if allocation["solver_status"] != "Optimal":
            raise ValueError(
                f"Optimization failed for {resource}"
            )

        distributed = allocation["allocation"]

        if set(distributed) != set(village_ids):
            raise ValueError("Incomplete village allocation")

        for location, quantity in distributed.items():

            demand = updated_plan["village_details"][
                location
            ]["requirements"][requirement_key]

            if type(quantity) is not int or not 0 <= quantity <= demand:
                raise ValueError("Invalid allocated quantity")

            if allocation["unmet_demand"][location] != demand - quantity:
                raise ValueError("Incorrect unmet demand")

        total = sum(distributed.values())

        if total > updated_inventory[resource]:
            raise ValueError(
                f"Allocation exceeds available {resource}"
            )

        if total != allocation["total_allocated"]:
            raise ValueError("Allocation total mismatch")

        if allocation["remaining_resources"] != updated_inventory[resource] - total:
            raise ValueError("Remaining inventory mismatch")

    # 7. Preserve metadata for future reallocation

    updated_plan.update({
        "disaster_id": disaster_id,
        "disaster_name": data["disaster"]["name"],
        "allocation_mode": "pooled_inventory",
        "plan_only": True,
        "requested_minimum_coverage": minimum_coverage,
        "village_ids": village_ids
    })

    # 8. Return updated plan and comparison

    return {
        "disaster_id": disaster_id,
        "disaster_name": data["disaster"]["name"],
        "plan_only": True,
        **result
    }
