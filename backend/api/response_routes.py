
from flask import Blueprint, request, jsonify

from hybrid_monitoring.integrated_response import (
    process_multiple_disasters
)

response_bp = Blueprint("response", __name__)


@response_bp.route(
    "/api/disaster/response",
    methods=["POST"]
)
def integrated_disaster_response():

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "error": "Valid JSON data is required"
        }), 400

    disaster_reports = data.get("disaster_reports")
    inventory = data.get("inventory")
    days = data.get("days", 1)
    minimum_coverage = data.get("minimum_coverage", 0.5)

    # Validate disaster reports
    if not isinstance(disaster_reports, list) or \
       not disaster_reports:
        return jsonify({
            "error": "Disaster reports are required"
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
            "error": "Invalid minimum coverage"
        }), 400

    # Validate individual disaster reports
    for report in disaster_reports:

        if not isinstance(report, dict):
            return jsonify({
                "error": "Invalid disaster report"
            }), 400

        automatic_data = report.get("automatic_data")
        manual_report = report.get("manual_report")

        if not isinstance(automatic_data, dict):
            return jsonify({
                "error": "Automatic monitoring data is required"
            }), 400

        required_fields = [
            "location",
            "monitoring_time",
            "rainfall_24h",
            "rainfall_risk",
            "river_discharge"
        ]

        for field in required_fields:

            if field not in automatic_data:
                return jsonify({
                    "error": f"Missing monitoring field: {field}"
                }), 400

        location = automatic_data["location"]

        if not isinstance(location, str) or not location.strip():
            return jsonify({
                "error": "Invalid monitoring location"
            }), 400

        # Ground report may not yet be available
        if manual_report is None:
            continue

        if not isinstance(manual_report, dict):
            return jsonify({
                "error": "Invalid ground report"
            }), 400

        for field in ["location", "disaster_type"]:

            value = manual_report.get(field)

            if not isinstance(value, str) or not value.strip():
                return jsonify({
                    "error": f"Invalid ground report {field}"
                }), 400

        for field in [
            "population_affected",
            "injured_people"
        ]:

            value = manual_report.get(field)

            if type(value) is not int or value < 0:
                return jsonify({
                    "error": f"Invalid {field}"
                }), 400

        if (
            manual_report["injured_people"]
            > manual_report["population_affected"]
        ):
            return jsonify({
                "error": "Injuries exceed affected population"
            }), 400

        for field in [
            "infrastructure_damage",
            "hazard_intensity"
        ]:

            value = manual_report.get(field)

            if (
                type(value) not in (int, float)
                or not 0 <= value <= 10
            ):
                return jsonify({
                    "error": f"Invalid {field}"
                }), 400

    # Execute integrated disaster response
    result = process_multiple_disasters(
        disaster_reports=disaster_reports,
        inventory=inventory,
        days=days,
        minimum_coverage=minimum_coverage
    )

    if "error" in result:
        return jsonify(result), 400

    return jsonify(result), 200

from hybrid_monitoring.live_response import (
    process_live_response
)


@response_bp.route(
    "/api/disaster/live-response",
    methods=["POST"]
)
def live_disaster_response():

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "error": "Valid JSON data is required"
        }), 400

    locations = data.get("locations")
    ground_reports = data.get("ground_reports", {})
    inventory = data.get("inventory")
    days = data.get("days", 1)
    minimum_coverage = data.get("minimum_coverage", 0.5)

    # Validate locations
    if not isinstance(locations, list) or not locations:
        return jsonify({
            "error": "Monitoring locations are required"
        }), 400

    seen_locations = set()

    for location in locations:

        if not isinstance(location, dict):
            return jsonify({
                "error": "Invalid location data"
            }), 400

        name = location.get("location")
        latitude = location.get("latitude")
        longitude = location.get("longitude")

        if not isinstance(name, str) or not name.strip():
            return jsonify({
                "error": "Invalid location name"
            }), 400

        if name in seen_locations:
            return jsonify({
                "error": "Duplicate monitoring location"
            }), 400

        seen_locations.add(name)

        if type(latitude) not in (int, float) or not -90 <= latitude <= 90:
            return jsonify({
                "error": "Invalid latitude"
            }), 400

        if type(longitude) not in (int, float) or not -180 <= longitude <= 180:
            return jsonify({
                "error": "Invalid longitude"
            }), 400

    # Validate ground reports
    if not isinstance(ground_reports, dict):
        return jsonify({
            "error": "Invalid ground reports"
        }), 400

    for name, report in ground_reports.items():

        if not isinstance(report, dict):
            return jsonify({
                "error": "Invalid ground report"
            }), 400

        if name not in seen_locations:
            return jsonify({
                "error": "Unknown ground report location"
            }), 400

        if report.get("location") != name:
            return jsonify({
                "error": "Ground report location mismatch"
            }), 400

        if report.get("disaster_type") != "Flood":
            return jsonify({
                "error": "Only flood reports are supported"
            }), 400

        for field in ["population_affected", "injured_people"]:

            value = report.get(field)

            if type(value) is not int or value < 0:
                return jsonify({
                    "error": f"Invalid {field}"
                }), 400

        if report["injured_people"] > report["population_affected"]:
            return jsonify({
                "error": "Invalid injury count"
            }), 400

        for field in ["infrastructure_damage", "hazard_intensity"]:

            value = report.get(field)

            if type(value) not in (int, float) or not 0 <= value <= 10:
                return jsonify({
                    "error": f"Invalid {field}"
                }), 400

    # Validate inventory
    if not isinstance(inventory, dict):
        return jsonify({
            "error": "Inventory is required"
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

    # Execute live monitoring and response
    result = process_live_response(
        locations=locations,
        ground_reports=ground_reports,
        inventory=inventory,
        days=days,
        minimum_coverage=minimum_coverage
    )

    if "error" in result.get("response", {}):
        return jsonify(result), 400

    return jsonify(result), 200

