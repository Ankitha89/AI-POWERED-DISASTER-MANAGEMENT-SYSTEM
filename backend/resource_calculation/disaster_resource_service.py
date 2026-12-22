
from database.ai_data_service import get_disaster_ai_data

from resource_calculation.resource_calculator import (
    calculate_resources
)


def calculate_disaster_resources(client, disaster_id, days=1):

    if type(days) is not int or days <= 0:
        raise ValueError("Days must be a positive integer")

    # 1. Retrieve validated database inputs

    data = get_disaster_ai_data(
        client,
        disaster_id
    )

    villages = data["villages"]
    inventory = data["inventory"]

    village_requirements = []

    total_requirements = {
        "food": 0,
        "water": 0,
        "medical": 0
    }

    # 2. Calculate individual village requirements

    for village in villages:

        requirements = calculate_resources(
            population_affected=village["population_affected"],
            injured_people=village["injured_people"],
            days=days
        )

        if "error" in requirements:
            raise ValueError(requirements["error"])

        village_requirements.append({
            "village_id": village["village_id"],
            "location": village["location"],
            "severity": village["severity"],
            "severity_score": village["severity_score"],
            **requirements
        })

        # 3. Calculate total requirements

        total_requirements["food"] += (
            requirements["food_required_meals"]
        )

        total_requirements["water"] += (
            requirements["water_required_litres"]
        )

        total_requirements["medical"] += (
            requirements["medical_kits_required"]
        )

    # 4. Calculate shortages and surplus

    shortages = {}
    surplus = {}

    for resource in total_requirements:

        required = total_requirements[resource]
        available = inventory[resource]

        shortages[resource] = max(
            required - available, 0
        )

        surplus[resource] = max(
            available - required, 0
        )

    # 5. Return complete resource analysis

    return {
        "disaster_id": disaster_id,
        "disaster_name": data["disaster"]["name"],
        "days": days,
        "total_affected_population": sum(
            v["population_affected"] for v in villages
        ),
        "total_injured_people": sum(
            v["injured_people"] for v in villages
        ),
        "village_requirements": village_requirements,
        "total_requirements": total_requirements,
        "available_inventory": inventory,
        "shortages": shortages,
        "surplus": surplus
    }
