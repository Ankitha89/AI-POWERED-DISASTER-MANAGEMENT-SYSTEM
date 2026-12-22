
from pprint import pprint

from resource_allocation.resource_priority import (
    calculate_resource_priorities
)


# Village A: Severe infrastructure damage,
# but fewer injured people

print("\nVILLAGE A - CRITICAL SEVERITY")

village_a = calculate_resource_priorities(
    population_affected=1000,
    injured_people=20,
    infrastructure_damage=9,
    hazard_intensity=9,
    severity="Critical"
)

pprint(village_a)


# Village B: Less infrastructure damage,
# but more injured people

print("\nVILLAGE B - MODERATE SEVERITY")

village_b = calculate_resource_priorities(
    population_affected=800,
    injured_people=150,
    infrastructure_damage=4,
    hazard_intensity=5,
    severity="Moderate"
)

pprint(village_b)


# Compare resource priorities

print("\nRESOURCE PRIORITY COMPARISON")

for resource in [
    "food_priority",
    "water_priority",
    "medical_priority"
]:

    if village_a[resource] > village_b[resource]:
        higher_priority = "Village A"

    elif village_b[resource] > village_a[resource]:
        higher_priority = "Village B"

    else:
        higher_priority = "Equal Priority"

    print(resource, ":", higher_priority)
