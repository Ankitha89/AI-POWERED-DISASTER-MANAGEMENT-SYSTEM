
def calculate_resource_priorities(
    population_affected,
    injured_people,
    infrastructure_damage,
    hazard_intensity,
    severity
):

    severity_scores = {
        "Low": 2.5,
        "Moderate": 5,
        "High": 7.5,
        "Critical": 10
    }

    # Validate input
    if severity not in severity_scores:
        return {"error": "Invalid severity"}

    if population_affected < 0 or injured_people < 0:
        return {"error": "Invalid population or injuries"}

    if injured_people > population_affected:
        return {"error": "Injuries exceed affected population"}

    if not 0 <= infrastructure_damage <= 10:
        return {"error": "Invalid infrastructure damage"}

    if not 0 <= hazard_intensity <= 10:
        return {"error": "Invalid hazard intensity"}

    # Normalize scores to a scale of 0 to 10
    population_score = min(population_affected / 1000 * 10, 10)

    injury_score = min(injured_people / 100 * 10, 10)

    severity_score = severity_scores[severity]

    # Food priority
    food_priority = (
        population_score * 0.60
        + infrastructure_damage * 0.20
        + severity_score * 0.20
    )

    # Drinking water priority
    water_priority = (
        population_score * 0.40
        + infrastructure_damage * 0.30
        + hazard_intensity * 0.20
        + severity_score * 0.10
    )

    # Medical priority
    medical_priority = (
        injury_score * 0.80
        + severity_score * 0.10
        + hazard_intensity * 0.10
    )

    return {
        "food_priority": round(food_priority, 2),
        "water_priority": round(water_priority, 2),
        "medical_priority": round(medical_priority, 2)
    }
