
# Member 4 - Backend API Documentation

## Project
AI-Powered Multi-Disaster Monitoring and Dynamic Resource Allocation System

## Technology Stack
- Python Flask
- Scikit-learn
- PuLP and HiGHS
- Open-Meteo APIs
- React.js and TypeScript (Frontend)
- Supabase PostgreSQL (Planned integration)

## Local Base URL
http://127.0.0.1:5001

## Available APIs

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/health | Check backend status |
| POST | /api/monitoring/flood | Fetch live flood monitoring data |
| POST | /api/severity/predict | Predict disaster severity |
| POST | /api/resources/calculate | Calculate resource requirements |
| POST | /api/allocation/optimize | Optimize resource allocation |
| POST | /api/allocation/compare | Compare allocation methods |
| POST | /api/allocation/reallocate | Generate updated allocation plan |
| POST | /api/disaster/response | Integrated disaster response |
| POST | /api/disaster/live-response | Live monitoring and integrated response |

## Request Format
Content-Type: application/json

## Allocation Methods
1. Equal Allocation
2. Severity-Based Allocation
3. Optimized Allocation using PuLP

## Resource Types
- Food (meals)
- Drinking water (litres)
- Medical kits

## Severity Levels
- Low
- Moderate
- High
- Critical

## Monitoring Modes
- Automatic monitoring
- Manual ground reporting
- Hybrid monitoring

## Current Limitations
- Database integration pending
- Authentication integration pending
- Ground reports and inventory are simulated in tests
- Severity model trained on synthetic data
- Live automatic monitoring currently supports floods
- Allocation plans do not execute physical distribution

## Running the Backend

1. Activate the virtual environment.
2. Install dependencies:
   python -m pip install -r requirements.txt
3. Start Flask:
   python app.py

### 6. Allocation Comparison

POST /api/allocation/compare

Request:
```json
{
    "demands": {
        "Village A": 2,
        "Village B": 15,
        "Village C": 4
    },
    "severities": {
        "Village A": "Critical",
        "Village B": "Moderate",
        "Village C": "High"
    },
    "priorities": {
        "Village A": 3.5,
        "Village B": 9,
        "Village C": 4.65
    },
    "available_resources": 12,
    "minimum_coverage": 0.5
}
```

Response contains:
- Equal allocation results
- Severity-based allocation results
- Optimized allocation results
- Total shortage
- Resource utilization percentage
- Demand fulfilment percentage
- Village-wise coverage
- Priority-weighted score
- Execution time

### 7. Dynamic Resource Reallocation

POST /api/allocation/reallocate

Required request fields:
- previous_result: Complete previous optimization response
- updated_villages: Updated village details
- updated_inventory: Updated food, water and medical stock

Optional request fields:
- days: Default 1
- minimum_coverage: Default 0.5

Response contains:
- Previous allocation
- Updated allocation
- Allocation differences
- Previous and updated shortages
- Shortage reduction
- Updated allocation plan

### 8. Integrated Disaster Response

POST /api/disaster/response

Request:
```json
{
    "disaster_reports": [
        {
            "automatic_data": {
                "location": "Dhemaji",
                "monitoring_time": "2026-12-02T04:00:00Z",
                "rainfall_24h": 80,
                "rainfall_risk": "High",
                "river_discharge": [],
                "errors": []
            },
            "manual_report": {
                "disaster_type": "Flood",
                "location": "Dhemaji",
                "population_affected": 800,
                "injured_people": 45,
                "infrastructure_damage": 7,
                "hazard_intensity": 8
            }
        }
    ],
    "inventory": {
        "food": 3000,
        "water": 3000,
        "medical": 6
    },
    "days": 1,
    "minimum_coverage": 0.5
}
```

Response contains:
- Integrated response status
- Processed villages
- Severity assessments
- Pending ground reports
- Rejected reports
- Resource requirements
- Optimized allocation results

### 9. Live Disaster Response

POST /api/disaster/live-response

Request:
```json
{
    "locations": [
        {
            "location": "Dhemaji",
            "latitude": 27.48,
            "longitude": 94.58
        }
    ],
    "ground_reports": {
        "Dhemaji": {
            "disaster_type": "Flood",
            "location": "Dhemaji",
            "population_affected": 800,
            "injured_people": 45,
            "infrastructure_damage": 7,
            "hazard_intensity": 8
        }
    },
    "inventory": {
        "food": 3000,
        "water": 3000,
        "medical": 6
    },
    "days": 1,
    "minimum_coverage": 0.5
}
```

Response contains:
- Monitoring mode
- Number of monitored locations
- Live rainfall forecasts
- River discharge forecasts
- Monitoring errors
- Integrated disaster response
- Optimized allocation results

## Automatic Response Scheduler

File:
hybrid_monitoring/response_scheduler.py

Test command:
python test_response_scheduler.py

Testing interval: 60 seconds

The scheduler periodically fetches live forecasts and
processes supplied ground reports and inventory.

Database-driven updates and persistent storage are pending.

## Integration Requirements

- Common Flask backend
- Shared Supabase database
- Supabase authentication
- Role-based authorization
- Verified ground reports
- Updated resource inventory
- Frontend API integration
- Persistent monitoring and allocation records

## Testing Disclaimer

Example ground reports and inventory are simulated.
Weather and river forecasts are not confirmation of
an actual disaster.

The severity model uses synthetic training data.
Resource calculations and optimization priorities use
prototype assumptions.

Allocation results are proposed plans, not completed
physical resource distributions.
