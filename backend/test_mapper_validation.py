from database.ai_data_mapper import map_village_data

sample = {
    "location": "Village A",
    "population_affected": 800,
    "injured_people": 60,
    "infrastructure_damage": 8,
    "hazard_intensity": 9
}

missing_injuries = sample.copy()
del missing_injuries["injured_people"]

test_cases = {
    "Missing injury count": missing_injuries,

    "Unknown injury count": {
        **sample, "injured_people": None
    },

    "Negative population": {
        **sample, "population_affected": -100
    },

    "Excessive injuries": {
        **sample, "injured_people": 900
    },

    "Invalid hazard intensity": {
        **sample, "hazard_intensity": 15
    },

    "Confirmed zero injuries": {
        **sample, "injured_people": 0
    }
}

for name, record in test_cases.items():

    print(f"\n--- {name} ---")

    try:
        result = map_village_data(record)
        print("Accepted:", result)

    except (KeyError, TypeError, ValueError) as error:
        print("Rejected:", error)