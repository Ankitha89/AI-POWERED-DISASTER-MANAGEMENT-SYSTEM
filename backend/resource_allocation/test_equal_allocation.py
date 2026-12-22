
from pprint import pprint

from resource_allocation.equal_allocation import equal_allocate


# Food requirements of affected villages
demands = {
    "Village A": 3000,
    "Village B": 2400,
    "Village C": 1500
}


# TEST 1: Insufficient resources
print("\nTEST 1: INSUFFICIENT RESOURCES")

result1 = equal_allocate(demands, 5000)

pprint(result1)


# TEST 2: Sufficient resources
print("\nTEST 2: SUFFICIENT RESOURCES")

result2 = equal_allocate(demands, 6900)

pprint(result2)


# TEST 3: Excess resources
print("\nTEST 3: EXCESS RESOURCES")

result3 = equal_allocate(demands, 8000)

pprint(result3)


# TEST 4: No available resources
print("\nTEST 4: NO AVAILABLE RESOURCES")

result4 = equal_allocate(demands, 0)

pprint(result4)
