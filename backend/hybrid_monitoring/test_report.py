
import joblib
import pandas as pd

from hybrid_monitoring.report_handler import submit_disaster_report

# Step 1: Submit a disaster report
report = submit_disaster_report(
    disaster_type="Flood",
    location="Village A",
    population_affected=500,
    injured_people=25,
    infrastructure_damage=7,
    hazard_intensity=8
)

print("DISASTER REPORT")
print(report)

# Step 2: Load the existing trained ML model
model = joblib.load("severity_assessment/severity_model.pkl")

# Step 3: Prepare report data for prediction
input_data = pd.DataFrame([{
    "disaster_type": report["disaster_type"],
    "population_affected": report["population_affected"],
    "injured_people": report["injured_people"],
    "infrastructure_damage": report["infrastructure_damage"],
    "hazard_intensity": report["hazard_intensity"]
}])

# Step 4: Predict severity
prediction = model.predict(input_data)

print("\nPREDICTED DISASTER SEVERITY:")
print(prediction[0])

print("\nINVALID REPORT TEST")

invalid_report = submit_disaster_report(
    disaster_type="Flood",
    location="Village B",
    population_affected=-100,
    injured_people=20,
    infrastructure_damage=5,
    hazard_intensity=6
)

print(invalid_report)
