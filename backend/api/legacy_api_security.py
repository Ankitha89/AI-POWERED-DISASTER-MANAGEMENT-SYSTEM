from flask import request, jsonify, current_app

from database.supabase_client import (
    get_authenticated_client
)

from database.authorization import require_government


# Retired operational endpoints

RETIRED_ENDPOINTS = {
    "/api/resources/calculate":
        "/api/disasters/<disaster_id>/requirements",

    "/api/allocation/optimize":
        "/api/disasters/<disaster_id>/allocate",

    "/api/allocation/reallocate":
        "/api/disasters/<disaster_id>/reallocate",

    "/api/disaster/response":
        "/api/disasters/<disaster_id>/allocate",

    "/api/disaster/live-response":
        "/api/disasters/<disaster_id>/monitor"
}


# Legacy endpoints retained for Government use

PROTECTED_ENDPOINTS = {
    "/api/allocation/compare",
    "/api/severity/predict",
    "/api/monitoring/flood"
}


def register_legacy_api_security(app):

    @app.before_request
    def protect_legacy_apis():

        # Allow CORS preflight requests

        if request.method == "OPTIONS":
            return None

        path = request.path.rstrip("/")

        # Block retired operational APIs

        if path in RETIRED_ENDPOINTS:

            return jsonify({
                "error": "Legacy operational API retired",
                "message": (
                    "Use the verified disaster-specific API."
                ),
                "replacement": RETIRED_ENDPOINTS[path]
            }), 410

        # Other APIs retain their existing security

        if path not in PROTECTED_ENDPOINTS:
            return None

        # Validate bearer token

        authorization = request.headers.get(
            "Authorization", ""
        )

        parts = authorization.split()

        if (
            len(parts) != 2
            or parts[0].lower() != "bearer"
        ):

            return jsonify({
                "error": "Authentication required"
            }), 401

        access_token = parts[1]

        # Validate Supabase session

        try:

            get_authenticated_client(access_token)

        except Exception:

            return jsonify({
                "error": "Invalid or unavailable session"
            }), 401

        # Validate Government authorization

        try:

            require_government(access_token)

        except PermissionError:

            return jsonify({
                "error": "Approved Government access required"
            }), 403

        except Exception:

            current_app.logger.exception(
                "Legacy API authorization failed"
            )

            return jsonify({
                "error": "Authorization service failed"
            }), 500

        return None

    @app.after_request
    def label_legacy_responses(response):

        path = request.path.rstrip("/")

        if (
            response.status_code == 200
            and response.is_json
        ):

            data = response.get_json()

            if isinstance(data, dict):

                if path == "/api/allocation/compare":

                    data["simulation_only"] = True
                    data["official_allocation"] = False
                    data["saved_to_database"] = False
                    data["ground_report_verified"] = False

                elif path == "/api/severity/predict":

                    data["preliminary_assessment"] = True
                    data["ground_report_verified"] = False

                elif path == "/api/monitoring/flood":

                    data["monitoring_only"] = True
                    data["automatic_allocation_enabled"] = False

                else:

                    return response

                response.set_data(
                    current_app.json.dumps(data)
                )

        return response