
import joblib
import pandas as pd
from pathlib import Path


# Existing trained ML model location
MODEL_PATH = (
    Path(__file__).resolve().parent.parent
    / "severity_assessment"
    / "severity_model.pkl"
)


def predict_hybrid_severity(combined_data):

    if "error" in combined_data:
        return combined_data

    required_fields = [
        "population_affected",
        "injured_people",
        "infrastructure_damage",
        "hazard_intensity"
    ]

    # Check whether ground-level data is available
    missing_fields = [
        field for field in required_fields
        if combined_data.get(field) is None
    ]

    if missing_fields:
        return {
            "location": combined_data["location"],
            "severity": None,
            "status": "Awaiting Ground Report",
            "missing_fields": missing_fields
        }

    # Load existing trained ML model
    model = joblib.load(MODEL_PATH)

    # Prepare input data
    input_data = pd.DataFrame([{
        "disaster_type": combined_data["disaster_type"],
        "population_affected": combined_data["population_affected"],
        "injured_people": combined_data["injured_people"],
        "infrastructure_damage": combined_data["infrastructure_damage"],
        "hazard_intensity": combined_data["hazard_intensity"]
    }])

    # Predict disaster severity
    prediction = model.predict(input_data)[0]

    return {
        "location": combined_data["location"],
        "disaster_type": combined_data["disaster_type"],
        "rainfall_risk": combined_data["rainfall_risk"],
        "severity": str(prediction),
        "status": "Preliminary Severity Assessment"
    }
