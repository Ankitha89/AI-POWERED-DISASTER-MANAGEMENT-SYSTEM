
def assess_severity(population_affected, injured_people,
                    infrastructure_damage, hazard_intensity):

    # Convert population into a score out of 10
    population_score = min(population_affected / 1000 * 10, 10)

    # Convert injured people into a score out of 10
    injury_score = min(injured_people / 100 * 10, 10)

    # Calculate weighted severity score
    total_score = (
        population_score * 0.30 +
        injury_score * 0.30 +
        infrastructure_damage * 0.25 +
        hazard_intensity * 0.15
    )

    # Determine disaster severity level
    if total_score >= 7:
        severity = "Critical"
    elif total_score >= 5:
        severity = "High"
    elif total_score >= 3:
        severity = "Moderate"
    else:
        severity = "Low"

    return {
        "population_score": round(population_score, 2),
        "injury_score": round(injury_score, 2),
        "total_score": round(total_score, 2),
        "severity": severity
    }
