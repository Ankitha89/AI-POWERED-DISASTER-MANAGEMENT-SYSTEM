
import json

from hybrid_monitoring.live_response import (
    process_live_response
)


# Locations to monitor
locations = [
    {
        "location": "Dhemaji",
        "latitude": 27.48,
        "longitude": 94.58
    },
    {
        "location": "Majuli",
        "latitude": 26.95,
        "longitude": 94.17
    },
    {
        "location": "Darbhanga",
        "latitude": 26.15,
        "longitude": 85.90
    }
]


# Simulated ground reports
ground_reports = {
    "Dhemaji": {
        "disaster_type": "Flood",
        "location": "Dhemaji",
        "population_affected": 800,
        "injured_people": 45,
        "infrastructure_damage": 7,
        "hazard_intensity": 8
    },
    "Majuli": {
        "disaster_type": "Flood",
        "location": "Majuli",
        "population_affected": 500,
        "injured_people": 25,
        "infrastructure_damage": 7,
        "hazard_intensity": 8
    }
}


# Simulated available inventory
inventory = {
    "food": 3000,
    "water": 3000,
    "medical": 6
}


# Execute live response
result = process_live_response(
    locations=locations,
    ground_reports=ground_reports,
    inventory=inventory,
    days=1,
    minimum_coverage=0.5
)


print("\nLIVE MONITORING WITH SIMULATED GROUND REPORTS")
print(json.dumps(result, indent=4))
