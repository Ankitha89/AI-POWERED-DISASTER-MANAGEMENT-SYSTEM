
from flask import Blueprint, request, jsonify

from resource_calculation.resource_calculator import (
    calculate_resources
)


resource_bp = Blueprint("resources", __name__)


@resource_bp.route(
    "/api/resources/calculate",
    methods=["POST"]
)
def resource_calculation():

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "error": "Valid JSON data is required"
        }), 400

    required_fields = [
        "population_affected",
        "injured_people"
    ]

    for field in required_fields:

        if field not in data:
            return jsonify({
                "error": f"Missing field: {field}"
            }), 400

        if type(data[field]) is not int:
            return jsonify({
                "error": f"{field} must be an integer"
            }), 400

    days = data.get("days", 1)

    if type(days) is not int or days <= 0:
        return jsonify({
            "error": "Days must be a positive integer"
        }), 400

    result = calculate_resources(
        population_affected=data["population_affected"],
        injured_people=data["injured_people"],
        days=days
    )

    if "error" in result:
        return jsonify(result), 400

    return jsonify(result), 200
