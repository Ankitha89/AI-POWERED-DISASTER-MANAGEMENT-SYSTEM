
def assess_rainfall_risk(rainfall_24h):

    if rainfall_24h < 0:
        return {"error": "Rainfall cannot be negative"}

    if rainfall_24h < 15:
        risk = "Low"

    elif rainfall_24h < 65:
        risk = "Moderate"

    elif rainfall_24h < 115:
        risk = "High"

    else:
        risk = "Very High"

    return {
        "rainfall_24h_mm": rainfall_24h,
        "rainfall_risk": risk
    }
