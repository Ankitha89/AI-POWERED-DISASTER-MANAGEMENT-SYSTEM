
from database.ai_data_mapper import map_supabase_village

# Sample record matching Supabase schema
record = {
    "id": "test-village-001",
    "disaster_id": "test-disaster-001",
    "village_name": "Village A",
    "district": "Ballari",
    "population": 1000,
    "affected_population": 800,
    "injured_people": 60,
    "infrastructure_damage": 8,
    "hazard_intensity": 9,
    "severity": "high"
}

# Test 1: Valid record
print("\nTEST 1: Valid Supabase record")

result = map_supabase_village(record)

for key, value in result.items():
    print(f"{key}: {value}")

assert result["location"] == "Village A"
assert result["population_affected"] == 800
assert result["severity"] == "Critical"
assert abs(result["severity_score"] - 7.55) < 0.001

print("Test passed.")


# Test 2: NULL and invalid inputs
print("\nTEST 2: Invalid records")

invalid_cases = [
    ("NULL injuries", {"injured_people": None}),
    ("NULL damage", {"infrastructure_damage": None}),
    ("NULL hazard", {"hazard_intensity": None}),
    ("Excess injuries", {"injured_people": 900}),
    ("Invalid damage", {"infrastructure_damage": 12}),
    ("Invalid hazard", {"hazard_intensity": -1}),
    ("Negative population", {"affected_population": -100}),
    ("Invalid village name", {"village_name": ""})
]

for name, changes in invalid_cases:

    invalid_record = record.copy()
    invalid_record.update(changes)

    try:
        map_supabase_village(invalid_record)

    except ValueError as error:
        print(f"{name}: Correctly rejected - {error}")

    else:
        raise AssertionError(f"{name}: Validation failed")


# Test 3: Confirmed zero injuries
print("\nTEST 3: Confirmed zero injuries")

zero_record = record.copy()
zero_record["injured_people"] = 0

result = map_supabase_village(zero_record)

assert result["injured_people"] == 0
assert result["severity"] == "High"
assert abs(result["severity_score"] - 5.75) < 0.001

print("Severity:", result["severity"])
print("Severity score:", result["severity_score"])
print("Test passed.")

print("\nAll Supabase village mapping tests passed.")
