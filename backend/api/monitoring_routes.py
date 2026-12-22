
from flask import Blueprint, request, jsonify

from hybrid_monitoring.flood_monitoring.combined_monitor import (
    monitor_flood
)


monitoring_bp = Blueprint("monitoring", __name__)


@monitoring_bp.route(
    "/api/monitoring/flood",
    methods=["POST"]
)
def flood_monitoring():

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "error": "Valid JSON data is required"
        }), 400

    required_fields = [
        "latitude",
        "longitude",
        "location"
    ]

    for field in required_fields:

        if field not in data:
            return jsonify({
                "error": f"Missing field: {field}"
            }), 400

    try:
        latitude = float(data["latitude"])
        longitude = float(data["longitude"])

    except (ValueError, TypeError):
        return jsonify({
            "error": "Invalid coordinates"
        }), 400

    location = data["location"]

    if not isinstance(location, str) or not location.strip():
        return jsonify({
            "error": "Invalid location"
        }), 400

    if not -90 <= latitude <= 90:
        return jsonify({
            "error": "Invalid latitude"
        }), 400

    if not -180 <= longitude <= 180:
        return jsonify({
            "error": "Invalid longitude"
        }), 400

    result = monitor_flood(
        latitude=latitude,
        longitude=longitude,
        location=location
    )

    return jsonify(result), 200
