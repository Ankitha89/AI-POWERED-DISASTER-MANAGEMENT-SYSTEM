from database.ai_data_mapper import (
    map_village_data,
    map_multiple_villages
)

from pprint import pprint

sample_villages = [
    {
        "location": "Village A",
        "population_affected": 800,
        "injured_people": 60,
        "infrastructure_damage": 8,
        "hazard_intensity": 9
    },
    {
        "location": "Village B",
        "population_affected": 400,
        "injured_people": 20,
        "infrastructure_damage": 5,
        "hazard_intensity": 6
    }
]

print("\n--- SINGLE VILLAGE MAPPING ---")

pprint(map_village_data(sample_villages[0]))

print("\n--- MULTIPLE VILLAGE MAPPING ---")

pprint(map_multiple_villages(sample_villages))

print("\nMapping test completed successfully")