
from pprint import pprint

from resource_allocation.multi_resource_allocation import (
    allocate_multiple_resources
)


# Simulated ground reports and severity results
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


# Available resource inventory
inventory = {
    "food": 5000,
    "water": 4500,
    "medical": 12
}


# Execute integrated optimization
result = allocate_multiple_resources(
    villages=villages,
    inventory=inventory,
    days=1,
    minimum_coverage=0.5
)


print("\nMULTI-RESOURCE OPTIMIZATION RESULT")

pprint(result)
