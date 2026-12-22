
import joblib
import pandas as pd

# Load the trained ML model
model = joblib.load("severity_assessment/severity_model.pkl")

# Create a new disaster record
new_disaster = pd.DataFrame([{
    "disaster_type": "Flood",
    "population_affected": 900,
    "injured_people": 85,
    "infrastructure_damage": 8,
    "hazard_intensity": 8
}])

# Predict disaster severity
prediction = model.predict(new_disaster)

print("NEW DISASTER DETAILS")
print(new_disaster.to_string(index=False))

print("\nPREDICTED DISASTER SEVERITY:")
print(prediction[0])
