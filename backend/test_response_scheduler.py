
from hybrid_monitoring.response_scheduler import (
    start_response_scheduler
)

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

# Simulated inventory
inventory = {
    "food": 3000,
    "water": 3000,
    "medical": 6
}

# Start automatic response scheduler
start_response_scheduler(
    locations=locations,
    ground_reports=ground_reports,
    inventory=inventory,
    interval_seconds=60
)
