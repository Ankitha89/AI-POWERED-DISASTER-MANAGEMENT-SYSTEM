from database.authorization import require_government
from flask import Blueprint, jsonify, request, current_app

from database.supabase_client import get_authenticated_client
from database.data_service import get_all_data

disaster_data_bp = Blueprint("disaster_data", __name__)


@disaster_data_bp.route("/api/disaster-data", methods=["GET"])
def disaster_data():

    header = request.headers.get("Authorization", "")

    if not header.startswith("Bearer "):
        return jsonify({
            "error": "Authentication required"
        }), 401

    token = header[7:].strip()

    try:
        supabase = get_authenticated_client(token)

    except Exception:
        return jsonify({
            "error": "Invalid session"
        }), 401

    try:
        data = get_all_data(supabase)

        return jsonify({
            "status": "success",
            "data": data
        }), 200

    except Exception:
        current_app.logger.error("Database retrieval failed")

        return jsonify({
            "error": "Database retrieval failed"
        }), 500

@disaster_data_bp.route(
    "/api/government/verify",
    methods=["GET"]
)
def verify_government():

    header = request.headers.get("Authorization", "")

    if not header.startswith("Bearer "):
        return jsonify({
            "error": "Authentication required"
        }), 401

    token = header[7:].strip()

    try:
        get_authenticated_client(token)

    except Exception:
        return jsonify({
            "error": "Invalid session"
        }), 401

    try:
        require_government(token)

        return jsonify({
            "status": "success",
            "role": "government",
            "message": "Government access granted"
        }), 200

    except PermissionError:
        return jsonify({
            "error": "Government access denied"
        }), 403

    except Exception:
        return jsonify({
            "error": "Authorization verification failed"
        }), 500

