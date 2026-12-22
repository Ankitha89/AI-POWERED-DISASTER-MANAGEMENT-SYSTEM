
from pprint import pprint

from resource_allocation.optimized_allocation import (
    optimized_allocate
)


demands = {
    "Village A": 3000,
    "Village B": 2400,
    "Village C": 1500
}

priorities = {
    "Village A": 9,
    "Village B": 7,
    "Village C": 5
}


# TEST 1: Insufficient resources
print("\nTEST 1: INSUFFICIENT RESOURCES")

pprint(optimized_allocate(demands, priorities, 5000))


# TEST 2: Sufficient resources
print("\nTEST 2: SUFFICIENT RESOURCES")

pprint(optimized_allocate(demands, priorities, 6900))


# TEST 3: Severe resource shortage
print("\nTEST 3: SEVERE RESOURCE SHORTAGE")

pprint(optimized_allocate(demands, priorities, 2000))


# TEST 4: No available resources
print("\nTEST 4: NO AVAILABLE RESOURCES")

pprint(optimized_allocate(demands, priorities, 0))


# TEST 5: Excess resources
print("\nTEST 5: EXCESS RESOURCES")

pprint(optimized_allocate(demands, priorities, 8000))


# TEST 6: Resource-specific medical priority
print("\nTEST 6: MEDICAL RESOURCE OPTIMIZATION")

medical_demands = {
    "Village A": 2,
    "Village B": 15
}

medical_priorities = {
    "Village A": 3.5,
    "Village B": 9.0
}

pprint(
    optimized_allocate(
        medical_demands,
        medical_priorities,
        10
    )
)
