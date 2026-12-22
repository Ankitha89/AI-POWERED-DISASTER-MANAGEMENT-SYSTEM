
from resource_calculation.resource_calculator import (
    calculate_resources
)

from resource_allocation.resource_priority import (
    calculate_resource_priorities
)

from resource_allocation.optimized_allocation import (
    optimized_allocate
)


def allocate_multiple_resources(
    villages,
    inventory,
    days=1,
    minimum_coverage=0.5
):

    if not villages:
        return {"error": "No affected villages provided"}

    # Initialize resource demands
    demands = {
        "food": {},
        "water": {},
        "medical": {}
    }

    # Initialize resource priorities
    priorities = {
        "food": {},
        "water": {},
        "medical": {}
    }

    village_details = {}

    # Process each affected village
    for village in villages:

        location = village["location"]

        if location in village_details:
            return {
                "error": f"Duplicate village: {location}"
            }

        # Calculate resource requirements
        requirements = calculate_resources(
            population_affected=village["population_affected"],
            injured_people=village["injured_people"],
            days=days
        )

        if "error" in requirements:
            return requirements

        # Calculate resource-specific priorities
        scores = calculate_resource_priorities(
            population_affected=village["population_affected"],
            injured_people=village["injured_people"],
            infrastructure_damage=village["infrastructure_damage"],
            hazard_intensity=village["hazard_intensity"],
            severity=village["severity"]
        )

        if "error" in scores:
            return scores

        # Store demands
        demands["food"][location] = requirements[
            "food_required_meals"
        ]

        demands["water"][location] = requirements[
            "water_required_litres"
        ]

        demands["medical"][location] = requirements[
            "medical_kits_required"
        ]

        # Store priorities
        priorities["food"][location] = scores[
            "food_priority"
        ]

        priorities["water"][location] = scores[
            "water_priority"
        ]

        priorities["medical"][location] = scores[
            "medical_priority"
        ]

        village_details[location] = {
            "severity": village["severity"],
            "requirements": requirements,
            "priorities": scores
        }

    # Optimize each resource independently
    results = {}

    for resource in ["food", "water", "medical"]:

        if resource not in inventory:
            return {
                "error": f"Missing inventory for {resource}"
            }

        result = optimized_allocate(
            demands=demands[resource],
            priorities=priorities[resource],
            available_resources=inventory[resource],
            minimum_coverage=minimum_coverage
        )

        if "error" in result:
            return {
                "resource": resource,
                "error": result
            }

        results[resource] = result

    return {
        "status": "Optimization Completed",
        "days": days,
        "village_details": village_details,
        "available_inventory": inventory,
        "optimized_allocations": results
    }
