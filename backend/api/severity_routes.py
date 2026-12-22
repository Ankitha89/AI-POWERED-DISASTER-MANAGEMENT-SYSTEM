
from flask import Blueprint, request, jsonify

from hybrid_monitoring.report_handler import (
    submit_disaster_report
)

from hybrid_monitoring.hybrid_severity import (
    predict_hybrid_severity
)


severity_bp = Blueprint("severity", __name__)


@severity_bp.route(
    "/api/severity/predict",
    methods=["POST"]
)
def predict_severity():

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "error": "Valid JSON data is required"
        }), 400

    required_fields = [
        "disaster_type",
        "location",
        "population_affected",
        "injured_people",
        "infrastructure_damage",
        "hazard_intensity"
    ]

    for field in required_fields:
        if field not in data:
            return jsonify({
                "error": f"Missing field: {field}"
            }), 400

    # Validate text fields
    for field in ["disaster_type", "location"]:
        if not isinstance(data[field], str) or not data[field].strip():
            return jsonify({
                "error": f"Invalid {field}"
            }), 400

    disaster_type = data["disaster_type"].strip().title()

    supported_disasters = [
        "Flood",
        "Fire",
        "Earthquake",
        "Cyclone",
        "Landslide"
    ]

    if disaster_type not in supported_disasters:
        return jsonify({
            "error": "Unsupported disaster type"
        }), 400

    # Validate population and injuries
    for field in ["population_affected", "injured_people"]:
        if type(data[field]) is not int:
            return jsonify({
                "error": f"{field} must be an integer"
            }), 400

    # Validate damage and hazard ratings
    for field in ["infrastructure_damage", "hazard_intensity"]:
        if type(data[field]) not in (int, float):
            return jsonify({
                "error": f"Invalid {field}"
            }), 400

        if not 0 <= data[field] <= 10:
            return jsonify({
                "error": f"{field} must be between 0 and 10"
            }), 400

    if data["injured_people"] > data["population_affected"]:
        return jsonify({
            "error": "Injuries cannot exceed affected population"
        }), 400

    # Process ground report
    report = submit_disaster_report(
        disaster_type=disaster_type,
        location=data["location"].strip(),
        population_affected=data["population_affected"],
        injured_people=data["injured_people"],
        infrastructure_damage=data["infrastructure_damage"],
        hazard_intensity=data["hazard_intensity"]
    )

    if "error" in report:
        return jsonify(report), 400

    # Optional automatic monitoring information
    report["rainfall_risk"] = data.get("rainfall_risk")

    # Execute existing AI model
    result = predict_hybrid_severity(report)

    if "error" in result:
        return jsonify(result), 400

    return jsonify(result), 200
