
import math


def calculate_resources(population_affected, injured_people, days=1):

    # Validate input
    if population_affected < 0 or injured_people < 0:
        return {"error": "Population and injuries cannot be negative"}

    if injured_people > population_affected:
        return {"error": "Injured people cannot exceed affected population"}

    if days <= 0:
        return {"error": "Number of days must be positive"}

    # Resource requirements per person
    FOOD_PER_PERSON = 3
    WATER_PER_PERSON = 3
    PEOPLE_PER_MEDICAL_KIT = 10

    # Calculate resource requirements
    food_required = population_affected * FOOD_PER_PERSON * days

    water_required = population_affected * WATER_PER_PERSON * days

    medical_kits_required = math.ceil(
        injured_people / PEOPLE_PER_MEDICAL_KIT
    )

    # Return calculated requirements
    return {
        "population_affected": population_affected,
        "injured_people": injured_people,
        "days": days,
        "food_required_meals": food_required,
        "water_required_litres": water_required,
        "medical_kits_required": medical_kits_required
    }
