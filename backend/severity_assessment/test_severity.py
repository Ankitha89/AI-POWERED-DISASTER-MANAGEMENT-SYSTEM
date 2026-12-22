
from severity_assessment.severity import assess_severity


# Test Case 1: Low Severity Disaster
result1 = assess_severity(
    population_affected=100,
    injured_people=5,
    infrastructure_damage=2,
    hazard_intensity=2
)

print("LOW SEVERITY TEST")
print(result1)


# Test Case 2: Moderate Severity Disaster
result2 = assess_severity(
    population_affected=400,
    injured_people=30,
    infrastructure_damage=5,
    hazard_intensity=5
)

print("\nMODERATE SEVERITY TEST")
print(result2)


# Test Case 3: Critical Severity Disaster
result3 = assess_severity(
    population_affected=1000,
    injured_people=100,
    infrastructure_damage=9,
    hazard_intensity=9
)

print("\nCRITICAL SEVERITY TEST")
print(result3)
