
from pprint import pprint
from copy import deepcopy

from resource_allocation.multi_resource_allocation import (
    allocate_multiple_resources
)

from resource_allocation.dynamic_reallocation import (
    dynamic_reallocate
)


# Initial affected villages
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
    }
]


# Initial inventory
inventory = {
    "food": 4000,
    "water": 3500,
    "medical": 10
}


# Generate initial allocation
initial_result = allocate_multiple_resources(
    villages=villages,
    inventory=inventory,
    days=1
)

print("\nINITIAL ALLOCATION")
pprint(initial_result)


# TEST 1: Additional resources received
updated_inventory = {
    "food": 5000,
    "water": 5000,
    "medical": 15
}

result_1 = dynamic_reallocate(
    previous_result=initial_result,
    updated_villages=villages,
    updated_inventory=updated_inventory
)

print("\nTEST 1: ADDITIONAL RESOURCES")
pprint(result_1["comparison"])


# TEST 2: Newly affected village
updated_villages = deepcopy(villages)

updated_villages.append({
    "location": "Village C",
    "population_affected": 500,
    "injured_people": 40,
    "infrastructure_damage": 6,
    "hazard_intensity": 7,
    "severity": "High"
})

result_2 = dynamic_reallocate(
    previous_result=result_1["updated_allocation_plan"],
    updated_villages=updated_villages,
    updated_inventory=updated_inventory
)

print("\nTEST 2: NEW AFFECTED VILLAGE")
pprint(result_2["comparison"])


# TEST 3: Existing disaster becomes worse
worsened_villages = deepcopy(updated_villages)

worsened_villages[1]["injured_people"] = 250
worsened_villages[1]["population_affected"] = 1200
worsened_villages[1]["infrastructure_damage"] = 8
worsened_villages[1]["hazard_intensity"] = 9
worsened_villages[1]["severity"] = "Critical"

result_3 = dynamic_reallocate(
    previous_result=result_2["updated_allocation_plan"],
    updated_villages=worsened_villages,
    updated_inventory=updated_inventory
)

print("\nTEST 3: WORSENED DISASTER CONDITIONS")
pprint(result_3["comparison"])

print("\nALL DYNAMIC REALLOCATION TESTS COMPLETED")
