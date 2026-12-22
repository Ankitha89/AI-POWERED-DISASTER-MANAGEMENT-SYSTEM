
def submit_disaster_report(
    disaster_type,
    location,
    population_affected,
    injured_people,
    infrastructure_damage,
    hazard_intensity
):
    # Validate disaster type
    if not disaster_type:
        return {"error": "Disaster type is required"}

    # Validate location
    if not location:
        return {"error": "Location is required"}

    # Validate numerical values
    if population_affected < 0 or injured_people < 0:
        return {"error": "Population and injured people cannot be negative"}

    if not 0 <= infrastructure_damage <= 10:
        return {"error": "Infrastructure damage must be between 0 and 10"}

    if not 0 <= hazard_intensity <= 10:
        return {"error": "Hazard intensity must be between 0 and 10"}

    # Create the disaster report
    report = {
        "disaster_type": disaster_type,
        "location": location,
        "population_affected": population_affected,
        "injured_people": injured_people,
        "infrastructure_damage": infrastructure_damage,
        "hazard_intensity": hazard_intensity
    }

    return report
