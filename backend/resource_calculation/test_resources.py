
from pprint import pprint

from resource_calculation.resource_calculator import calculate_resources


# TEST 1: Resource requirements for one day
print("\nTEST 1: ONE DAY REQUIREMENT")

result1 = calculate_resources(
    population_affected=800,
    injured_people=45,
    days=1
)

pprint(result1)


# TEST 2: Resource requirements for three days
print("\nTEST 2: THREE DAY REQUIREMENT")

result2 = calculate_resources(
    population_affected=800,
    injured_people=45,
    days=3
)

pprint(result2)


# TEST 3: Invalid disaster data
print("\nTEST 3: INVALID INPUT")

result3 = calculate_resources(
    population_affected=100,
    injured_people=150,
    days=1
)

pprint(result3)
