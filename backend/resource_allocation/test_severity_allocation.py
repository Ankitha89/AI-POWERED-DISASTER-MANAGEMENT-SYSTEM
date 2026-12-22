
from pprint import pprint

from resource_allocation.severity_allocation import severity_allocate


# Resource requirements
demands = {
    "Village A": 3000,
    "Village B": 2400,
    "Village C": 1500
}


# Disaster severity of each village
severities = {
    "Village A": "Critical",
    "Village B": "High",
    "Village C": "Moderate"
}


# TEST 1: Insufficient resources
print("\nTEST 1: INSUFFICIENT RESOURCES")

result1 = severity_allocate(demands, severities, 5000)

pprint(result1)


# TEST 2: Sufficient resources
print("\nTEST 2: SUFFICIENT RESOURCES")

result2 = severity_allocate(demands, severities, 6900)

pprint(result2)


# TEST 3: Severe resource shortage
print("\nTEST 3: SEVERE RESOURCE SHORTAGE")

result3 = severity_allocate(demands, severities, 2000)

pprint(result3)


# TEST 4: No available resources
print("\nTEST 4: NO AVAILABLE RESOURCES")

result4 = severity_allocate(demands, severities, 0)

pprint(result4)
