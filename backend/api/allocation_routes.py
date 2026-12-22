
from flask import Blueprint, request, jsonify

from resource_allocation.multi_resource_allocation import (
    allocate_multiple_resources
)


allocation_bp = Blueprint("allocation", __name__)


@allocation_bp.route(
    "/api/allocation/optimize",
    methods=["POST"]
)
def optimize_allocation():

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "error": "Valid JSON data is required"
        }), 400

    villages = data.get("villages")
    inventory = data.get("inventory")
    days = data.get("days", 1)
    minimum_coverage = data.get("minimum_coverage", 0.5)

    # Validate villages
    if not isinstance(villages, list) or not villages:
        return jsonify({
            "error": "Affected villages are required"
        }), 400

    # Validate inventory
    if not isinstance(inventory, dict):
        return jsonify({
            "error": "Resource inventory is required"
        }), 400

    for resource in ["food", "water", "medical"]:

        quantity = inventory.get(resource)

        if type(quantity) is not int or quantity < 0:
            return jsonify({
                "error": f"Invalid inventory for {resource}"
            }), 400

    # Validate duration
    if type(days) is not int or days <= 0:
        return jsonify({
            "error": "Days must be a positive integer"
        }), 400

    # Validate minimum coverage
    if (
        type(minimum_coverage) not in (int, float)
        or not 0 <= minimum_coverage <= 1
    ):
        return jsonify({
            "error": "Minimum coverage must be between 0 and 1"
        }), 400

    # Validate village details
    for village in villages:

        if not isinstance(village, dict):
            return jsonify({
                "error": "Invalid village data"
            }), 400

        location = village.get("location")

        if not isinstance(location, str) or not location.strip():
            return jsonify({
                "error": "Invalid village location"
            }), 400

        for field in ["population_affected", "injured_people"]:

            value = village.get(field)

            if type(value) is not int or value < 0:
                return jsonify({
                    "error": f"Invalid {field} for {location}"
                }), 400

        if village["injured_people"] > village["population_affected"]:
            return jsonify({
                "error": f"Invalid injury count for {location}"
            }), 400

        for field in ["infrastructure_damage", "hazard_intensity"]:

            value = village.get(field)

            if type(value) not in (int, float) or not 0 <= value <= 10:
                return jsonify({
                    "error": f"Invalid {field} for {location}"
                }), 400

        if village.get("severity") not in [
            "Low", "Moderate", "High", "Critical"
        ]:
            return jsonify({
                "error": f"Invalid severity for {location}"
            }), 400

    # Execute existing optimization module
    result = allocate_multiple_resources(
        villages=villages,
        inventory=inventory,
        days=days,
        minimum_coverage=minimum_coverage
    )

    if "error" in result:
        return jsonify(result), 400

    return jsonify(result), 200

from resource_allocation.compare_allocation import (
    compare_allocation_methods
)


@allocation_bp.route(
    "/api/allocation/compare",
    methods=["POST"]
)
def compare_allocations():

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "error": "Valid JSON data is required"
        }), 400

    demands = data.get("demands")
    severities = data.get("severities")
    priorities = data.get("priorities")
    available_resources = data.get("available_resources")
    minimum_coverage = data.get("minimum_coverage", 0.5)

    # Validate input dictionaries
    for name, value in [
        ("demands", demands),
        ("severities", severities),
        ("priorities", priorities)
    ]:

        if not isinstance(value, dict) or not value:
            return jsonify({
                "error": f"Invalid {name}"
            }), 400

    # Validate available resources
    if (
        type(available_resources) is not int
        or available_resources < 0
    ):
        return jsonify({
            "error": "Invalid available resources"
        }), 400

    # Validate minimum coverage
    if (
        type(minimum_coverage) not in (int, float)
        or not 0 <= minimum_coverage <= 1
    ):
        return jsonify({
            "error": "Invalid minimum coverage"
        }), 400

    # Validate village data
    for village, demand in demands.items():

        if not village.strip():
            return jsonify({
                "error": "Invalid village name"
            }), 400

        if type(demand) is not int or demand < 0:
            return jsonify({
                "error": f"Invalid demand for {village}"
            }), 400

        if severities.get(village) not in [
            "Low", "Moderate", "High", "Critical"
        ]:
            return jsonify({
                "error": f"Invalid severity for {village}"
            }), 400

        priority = priorities.get(village)

        if (
            type(priority) not in (int, float)
            or not 0 <= priority <= 10
        ):
            return jsonify({
                "error": f"Invalid priority for {village}"
            }), 400

    # Execute comparison module
    result = compare_allocation_methods(
        demands=demands,
        severities=severities,
        priorities=priorities,
        available_resources=available_resources,
        minimum_coverage=minimum_coverage
    )

    if "error" in result:
        return jsonify(result), 400

    return jsonify(result), 200

from resource_allocation.dynamic_reallocation import (
    dynamic_reallocate
)


@allocation_bp.route(
    "/api/allocation/reallocate",
    methods=["POST"]
)
def reallocate_resources():

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "error": "Valid JSON data is required"
        }), 400

    previous_result = data.get("previous_result")
    updated_villages = data.get("updated_villages")
    updated_inventory = data.get("updated_inventory")
    days = data.get("days", 1)
    minimum_coverage = data.get("minimum_coverage", 0.5)

    # Validate previous allocation
    if not isinstance(previous_result, dict):
        return jsonify({
            "error": "Previous allocation is required"
        }), 400

    old_allocations = previous_result.get(
        "optimized_allocations"
    )

    old_inventory = previous_result.get(
        "available_inventory"
    )

    if not isinstance(old_allocations, dict) or \
       not isinstance(old_inventory, dict):
        return jsonify({
            "error": "Invalid previous allocation plan"
        }), 400

    for resource in ["food", "water", "medical"]:

        old_data = old_allocations.get(resource)

        if not isinstance(old_data, dict):
            return jsonify({
                "error": f"Missing previous {resource} allocation"
            }), 400

        for field in ["allocation", "unmet_demand"]:

            values = old_data.get(field)

            if not isinstance(values, dict) or any(
                type(v) is not int or v < 0
                for v in values.values()
            ):
                return jsonify({
                    "error": f"Invalid previous {resource} {field}"
                }), 400

        for value in [
            old_data.get("total_allocated"),
            old_inventory.get(resource)
        ]:
            if type(value) is not int or value < 0:
                return jsonify({
                    "error": "Invalid previous resource quantity"
                }), 400

    # Validate updated villages
    if not isinstance(updated_villages, list) or \
       not updated_villages:
        return jsonify({
            "error": "Updated village details are required"
        }), 400

    for village in updated_villages:

        if not isinstance(village, dict):
            return jsonify({
                "error": "Invalid village data"
            }), 400

        location = village.get("location")

        if not isinstance(location, str) or not location.strip():
            return jsonify({
                "error": "Invalid village location"
            }), 400

        for field in ["population_affected", "injured_people"]:

            value = village.get(field)

            if type(value) is not int or value < 0:
                return jsonify({
                    "error": f"Invalid {field} for {location}"
                }), 400

        if village["injured_people"] > village["population_affected"]:
            return jsonify({
                "error": f"Invalid injury count for {location}"
            }), 400

        for field in ["infrastructure_damage", "hazard_intensity"]:

            value = village.get(field)

            if type(value) not in (int, float) or not 0 <= value <= 10:
                return jsonify({
                    "error": f"Invalid {field} for {location}"
                }), 400

        if village.get("severity") not in [
            "Low", "Moderate", "High", "Critical"
        ]:
            return jsonify({
                "error": f"Invalid severity for {location}"
            }), 400

    # Validate updated inventory
    if not isinstance(updated_inventory, dict):
        return jsonify({
            "error": "Updated inventory is required"
        }), 400

    for resource in ["food", "water", "medical"]:

        quantity = updated_inventory.get(resource)

        if type(quantity) is not int or quantity < 0:
            return jsonify({
                "error": f"Invalid inventory for {resource}"
            }), 400

    # Validate duration
    if type(days) is not int or days <= 0:
        return jsonify({
            "error": "Invalid number of days"
        }), 400

    # Validate minimum coverage
    if (
        type(minimum_coverage) not in (int, float)
        or not 0 <= minimum_coverage <= 1
    ):
        return jsonify({
            "error": "Invalid minimum coverage"
        }), 400

    # Execute existing dynamic reallocation module
    result = dynamic_reallocate(
        previous_result=previous_result,
        updated_villages=updated_villages,
        updated_inventory=updated_inventory,
        days=days,
        minimum_coverage=minimum_coverage
    )

    if "error" in result:
        return jsonify(result), 400

    return jsonify(result), 200



