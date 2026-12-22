
from resource_allocation.multi_resource_allocation import (
    allocate_multiple_resources
)


def dynamic_reallocate(
    previous_result,
    updated_villages,
    updated_inventory,
    days=1,
    minimum_coverage=0.5
):

    # Validate previous allocation
    if "optimized_allocations" not in previous_result:
        return {"error": "Invalid previous allocation result"}

    # Generate updated allocation plan
    new_result = allocate_multiple_resources(
        villages=updated_villages,
        inventory=updated_inventory,
        days=days,
        minimum_coverage=minimum_coverage
    )

    if "error" in new_result:
        return new_result

    comparison = {}

    # Compare each resource separately
    for resource in ["food", "water", "medical"]:

        old_data = previous_result[
            "optimized_allocations"
        ][resource]

        new_data = new_result[
            "optimized_allocations"
        ][resource]

        old_allocation = old_data["allocation"]
        new_allocation = new_data["allocation"]

        all_villages = sorted(
            set(old_allocation) | set(new_allocation)
        )

        village_changes = {}

        for village in all_villages:

            previous = old_allocation.get(village, 0)
            updated = new_allocation.get(village, 0)

            difference = updated - previous

            if difference > 0:
                status = "Increased"

            elif difference < 0:
                status = "Decreased"

            else:
                status = "Unchanged"

            village_changes[village] = {
                "previous_allocation": previous,
                "updated_allocation": updated,
                "difference": difference,
                "status": status
            }

        old_shortage = sum(
            old_data["unmet_demand"].values()
        )

        new_shortage = sum(
            new_data["unmet_demand"].values()
        )

        comparison[resource] = {
            "village_changes": village_changes,

            "previous_inventory":
                previous_result["available_inventory"][resource],

            "updated_inventory":
                updated_inventory[resource],

            "previous_total_allocated":
                old_data["total_allocated"],

            "updated_total_allocated":
                new_data["total_allocated"],

            "previous_shortage": old_shortage,

            "updated_shortage": new_shortage,

            "shortage_reduction":
                old_shortage - new_shortage
        }

    return {
        "status": "Dynamic Reallocation Completed",
        "comparison": comparison,
        "updated_allocation_plan": new_result
    }
