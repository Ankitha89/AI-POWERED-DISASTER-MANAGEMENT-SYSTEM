
from pprint import pprint
from datetime import datetime, timezone

from hybrid_monitoring.report_handler import (
    submit_disaster_report
)

from hybrid_monitoring.integrated_response import (
    process_multiple_disasters
)


# Generate simulated automatic monitoring data
def create_monitoring_data(location, rainfall, risk):

    return {
        "location": location,
        "monitoring_time": datetime.now(
            timezone.utc
        ).isoformat(),
        "rainfall_24h": rainfall,
        "rainfall_risk": risk,
        "river_discharge": [],
        "errors": []
    }


# Village A automatic monitoring
automatic_a = create_monitoring_data(
    "Village A", 140, "Very High"
)

# Village A ground report
report_a = submit_disaster_report(
    disaster_type="Flood",
    location="Village A",
    population_affected=1000,
    injured_people=20,
    infrastructure_damage=9,
    hazard_intensity=9
)


# Village B automatic monitoring
automatic_b = create_monitoring_data(
    "Village B", 80, "High"
)

# Village B ground report
report_b = submit_disaster_report(
    disaster_type="Flood",
    location="Village B",
    population_affected=800,
    injured_people=150,
    infrastructure_damage=4,
    hazard_intensity=5
)


# Village C automatic monitoring
automatic_c = create_monitoring_data(
    "Village C", 100, "High"
)


# Combine disaster records
disaster_reports = [
    {
        "automatic_data": automatic_a,
        "manual_report": report_a
    },
    {
        "automatic_data": automatic_b,
        "manual_report": report_b
    },
    {
        "automatic_data": automatic_c,
        "manual_report": None
    }
]


# Available resource inventory
inventory = {
    "food": 4000,
    "water": 3500,
    "medical": 10
}


# Execute complete response pipeline
result = process_multiple_disasters(
    disaster_reports=disaster_reports,
    inventory=inventory,
    days=1
)


print("\nCOMPLETE DISASTER RESPONSE RESULT")

pprint(result)
