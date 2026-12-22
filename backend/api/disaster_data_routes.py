from database.authorization import (
    require_government,
    require_ground_report_user
)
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



@disaster_data_bp.route(
    "/api/citizen/report-options",
    methods=["GET"]
)
def citizen_report_options():

    header = request.headers.get("Authorization", "")
    parts = header.split()

    if len(parts) != 2 or parts[0].lower() != "bearer":
        return jsonify({
            "error": "Authentication required"
        }), 401

    token = parts[1]

    try:
        get_authenticated_client(token)
    except Exception:
        return jsonify({
            "error": "Invalid session"
        }), 401

    try:
        client, user_id, role = require_ground_report_user(token)

    except PermissionError:
        return jsonify({
            "error": "Approved account required"
        }), 403

    except Exception:
        current_app.logger.exception(
            "Citizen authorization failed"
        )
        return jsonify({
            "error": "Authorization failed"
        }), 500

    try:

        disasters = (
            client.table("disasters")
            .select("id,name,disaster_type,location,status")
            .eq("status", "active")
            .order("name")
            .execute()
        ).data or []

        disaster_ids = [
            disaster["id"]
            for disaster in disasters
        ]

        villages = []

        if disaster_ids:
            villages = (
                client.table("affected_villages")
                .select(
                    "id,disaster_id,village_name,district,population"
                )
                .in_("disaster_id", disaster_ids)
                .order("village_name")
                .execute()
            ).data or []

        return jsonify({
            "status": "success",
            "data": {
                "disasters": disasters,
                "villages": villages
            }
        }), 200

    except Exception:
        current_app.logger.exception(
            "Citizen report options retrieval failed"
        )
        return jsonify({
            "error": "Unable to retrieve report options"
        }), 500
