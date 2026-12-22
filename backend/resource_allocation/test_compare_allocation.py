
from pprint import pprint

from resource_allocation.compare_allocation import (
    compare_allocation_methods
)

from resource_allocation.resource_priority import (
    calculate_resource_priorities
)

from resource_calculation.resource_calculator import (
    calculate_resources
)


# Sample affected villages
villages = [
    {
        "location": "Village A",
        "population_affected": 1000,
        "injured_people": 20,
        "infrastructure_damage": 9,
        "hazard_intensity": 9,
        "severity": "Critical"
    },
    {
        "location": "Village B",
        "population_affected": 800,
        "injured_people": 150,
        "infrastructure_damage": 4,
        "hazard_intensity": 5,
        "severity": "Moderate"
    },
    {
        "location": "Village C",
        "population_affected": 500,
        "injured_people": 40,
        "infrastructure_damage": 6,
        "hazard_intensity": 7,
        "severity": "High"
    }
]


# Available resources
inventory = {
    "food": 5000,
    "water": 4500,
    "medical": 12
}


# Initialize dictionaries
demands = {
    "food": {},
    "water": {},
    "medical": {}
}

priorities = {
    "food": {},
    "water": {},
    "medical": {}
}

severities = {}


# Calculate requirements and priorities
for village in villages:

    location = village["location"]

    severities[location] = village["severity"]

    requirements = calculate_resources(
        population_affected=village["population_affected"],
        injured_people=village["injured_people"],
        days=1
    )

    scores = calculate_resource_priorities(
        population_affected=village["population_affected"],
        injured_people=village["injured_people"],
        infrastructure_damage=village["infrastructure_damage"],
        hazard_intensity=village["hazard_intensity"],
        severity=village["severity"]
    )

    demands["food"][location] = requirements[
        "food_required_meals"
    ]

    demands["water"][location] = requirements[
        "water_required_litres"
    ]

    demands["medical"][location] = requirements[
        "medical_kits_required"
    ]

    priorities["food"][location] = scores[
        "food_priority"
    ]

    priorities["water"][location] = scores[
        "water_priority"
    ]

    priorities["medical"][location] = scores[
        "medical_priority"
    ]


# Compare all three resources
for resource in ["food", "water", "medical"]:

    print("\n" + "=" * 60)

    print(resource.upper(), "ALLOCATION COMPARISON")

    print("=" * 60)

    result = compare_allocation_methods(
        demands=demands[resource],
        severities=severities,
        priorities=priorities[resource],
        available_resources=inventory[resource],
        minimum_coverage=0.5
    )

    if "error" in result:
        raise RuntimeError(result)

    pprint(result)

    # Verify allocation constraints
    for method, data in result["comparison"].items():

        allocation = data["allocation"]

        assert sum(allocation.values()) <= inventory[resource]

        for village, quantity in allocation.items():
            assert 0 <= quantity <= demands[resource][village]

    print("\nAll allocation constraints passed.")


print("\nALL ALLOCATION COMPARISON TESTS COMPLETED")
