from database.ground_report_service import (
    create_ground_report,
    verify_ground_report
)

from postgrest.exceptions import APIError
from hybrid_monitoring.database_monitoring_cycle import (
    run_database_monitoring_cycle
)
from hybrid_monitoring.web_scheduler import (
    web_scheduler, SchedulerBusy, SchedulerForbidden
)
from flask import Blueprint, request, jsonify, current_app
from functools import wraps

from database.supabase_client import (
    get_authenticated_client
)

from database.authorization import (
    require_government,
    require_ground_report_user
)

from database.ai_data_service import get_disaster_ai_data

from resource_calculation.resource_calculator import (
    calculate_resources
)

from resource_allocation.disaster_allocation_service import (
    allocate_disaster_resources
)

from database.allocation_storage import (
    save_allocation_plan,
    get_allocation_plan,
    get_allocation_history
)

from resource_allocation.disaster_reallocation_service import (
    reallocate_disaster_resources
)


disaster_ai_bp = Blueprint(
    "disaster_ai",
    __name__
)


# Government authentication decorator

def government_required(function):

    @wraps(function)
    def wrapper(*args, **kwargs):

        authorization = request.headers.get(
            "Authorization", ""
        )

        parts = authorization.split()

        if len(parts) != 2 or parts[0].lower() != "bearer":
            return jsonify({
                "error": "Authentication required"
            }), 401

        access_token = parts[1]

        try:
            get_authenticated_client(access_token)

        except Exception:
            return jsonify({
                "error": "Invalid or unavailable session"
            }), 401

        try:
            client = require_government(access_token)

        except PermissionError:
            return jsonify({
                "error": "Approved Government access required"
            }), 403

        except Exception:
            current_app.logger.exception(
                "Government authorization failed"
            )
            return jsonify({
                "error": "Authorization service failed"
            }), 500

        try:
            return function(client, *args, **kwargs)

        except ValueError:
            return jsonify({
                "error": "Invalid input or incomplete disaster data"
            }), 400

        except Exception:
            current_app.logger.exception(
                "Disaster AI service failed"
            )
            return jsonify({
                "error": "Disaster AI service failed"
            }), 500

    return wrapper




def ground_report_user_required(function):

    @wraps(function)
    def wrapper(*args, **kwargs):

        authorization = request.headers.get(
            "Authorization", ""
        )

        parts = authorization.split()

        if len(parts) != 2 or parts[0].lower() != "bearer":
            return jsonify({
                "error": "Authentication required"
            }), 401

        access_token = parts[1]

        try:
            get_authenticated_client(access_token)

        except Exception:
            return jsonify({
                "error": "Invalid or unavailable session"
            }), 401

        try:
            client, user_id, role = require_ground_report_user(
                access_token
            )

        except PermissionError:
            return jsonify({
                "error": "Approved Government or Citizen access required"
            }), 403

        except Exception:
            current_app.logger.exception(
                "Ground report authorization failed"
            )
            return jsonify({
                "error": "Authorization service failed"
            }), 500

        try:
            return function(
                client, user_id, role, *args, **kwargs
            )

        except ValueError:
            return jsonify({
                "error": "Invalid ground report input"
            }), 400

        except APIError as exc:
            if str(exc.code) == "42501":
                return jsonify({
                    "error": "Ground report operation not authorized"
                }), 403

            current_app.logger.exception(
                "Ground report database operation failed"
            )
            return jsonify({
                "error": "Ground report service failed"
            }), 500

        except Exception:
            current_app.logger.exception(
                "Ground report service failed"
            )
            return jsonify({
                "error": "Ground report service failed"
            }), 500

    return wrapper


# API 1: Retrieve disaster AI data

@disaster_ai_bp.route(
    "/api/disasters/<uuid:disaster_id>/ai-data",
    methods=["GET"]
)
@government_required
def disaster_ai_data(client, disaster_id):

    result = get_disaster_ai_data(
        client,
        str(disaster_id)
    )

    return jsonify({
        "status": "success",
        "data": result
    }), 200


# API 2: Calculate resource requirements

@disaster_ai_bp.route(
    "/api/disasters/<uuid:disaster_id>/requirements",
    methods=["POST"]
)
@government_required
def disaster_requirements(client, disaster_id):

    body = request.get_json(silent=True)

    if not isinstance(body, dict):
        raise ValueError("Invalid request body")

    days = body.get("days", 1)

    if type(days) is not int or days <= 0:
        raise ValueError("Invalid number of days")

    data = get_disaster_ai_data(
        client,
        str(disaster_id)
    )

    village_requirements = []

    totals = {
        "food_required_meals": 0,
        "water_required_litres": 0,
        "medical_kits_required": 0
    }

    for village in data["villages"]:

        requirements = calculate_resources(
            population_affected=village["population_affected"],
            injured_people=village["injured_people"],
            days=days
        )

        if "error" in requirements:
            raise ValueError("Resource calculation failed")

        village_requirements.append({
            "village_id": village["village_id"],
            "location": village["location"],
            "severity": village["severity"],
            "requirements": requirements
        })

        for resource in totals:
            totals[resource] += requirements[resource]

    return jsonify({
        "status": "success",
        "disaster_id": str(disaster_id),
        "days": days,
        "villages": village_requirements,
        "total_requirements": totals
    }), 200


# API 3: Generate and save optimized allocation

@disaster_ai_bp.route(
    "/api/disasters/<uuid:disaster_id>/allocate",
    methods=["POST"]
)
@government_required
def disaster_allocate(client, disaster_id):

    body = request.get_json(silent=True)

    if not isinstance(body, dict):
        raise ValueError("Invalid request body")

    disaster_id = str(disaster_id)

    days = body.get("days", 1)

    minimum_coverage = body.get(
        "minimum_coverage", 0.5
    )

    # Generate optimized allocation

    result = allocate_disaster_resources(
        client=client,
        disaster_id=disaster_id,
        days=days,
        minimum_coverage=minimum_coverage
    )

    if "error" in result:
        raise ValueError("Allocation failed")

    # Permanently save allocation plan

    saved_plan = save_allocation_plan(
        client=client,
        disaster_id=disaster_id,
        allocation_result=result,
        days=days,
        minimum_coverage=minimum_coverage
    )

    # Return allocation result and storage details

    return jsonify({
        **result,
        "plan_id": saved_plan["id"],
        "plan_type": saved_plan["plan_type"],
        "created_at": saved_plan["created_at"],
        "saved_to_database": True
    }), 200


# API 4: Run disaster monitoring

@disaster_ai_bp.route(
    "/api/disasters/<uuid:disaster_id>/monitor",
    methods=["POST"]
)
@government_required
def disaster_monitor(client, disaster_id):

    try:
        result = web_scheduler.run_manual(
            client, str(disaster_id), runner=run_database_monitoring_cycle
        )
    except SchedulerBusy as error:
        return jsonify({"error": str(error)}), 409

    return jsonify(result), 200
# API 5: Generate and save dynamic reallocation

@disaster_ai_bp.route(
    "/api/disasters/<uuid:disaster_id>/reallocate",
    methods=["POST"]
)
@government_required
def disaster_reallocate(client, disaster_id):

    body = request.get_json(silent=True)

    if not isinstance(body, dict):
        raise ValueError("Invalid request body")

    disaster_id = str(disaster_id)

    previous_plan_id = body.get("previous_plan_id")

    if not previous_plan_id:
        raise ValueError("Previous plan ID is required")

    # Retrieve previous plan from Supabase

    previous_plan = get_allocation_plan(
        client,
        previous_plan_id
    )

    if previous_plan["disaster_id"] != disaster_id:
        raise ValueError("Disaster ID mismatch")

    previous_result = previous_plan["allocation_result"]

    days = previous_plan["days"]

    minimum_coverage = body.get(
        "minimum_coverage",
        previous_plan["minimum_coverage"]
    )

    # Generate updated allocation using current database data

    result = reallocate_disaster_resources(
        client=client,
        disaster_id=disaster_id,
        previous_result=previous_result,
        days=days,
        minimum_coverage=minimum_coverage
    )

    if "error" in result:
        raise ValueError("Dynamic reallocation failed")

    updated_plan = result["updated_allocation_plan"]

    # Save updated allocation in Supabase

    saved_plan = save_allocation_plan(
        client=client,
        disaster_id=disaster_id,
        allocation_result=updated_plan,
        days=days,
        minimum_coverage=minimum_coverage,
        previous_plan_id=previous_plan["id"]
    )

    # Return updated allocation and comparison

    return jsonify({
        **result,
        "plan_id": saved_plan["id"],
        "previous_plan_id": previous_plan["id"],
        "plan_type": saved_plan["plan_type"],
        "created_at": saved_plan["created_at"],
        "saved_to_database": True
    }), 200
# API 6: Retrieve allocation history

@disaster_ai_bp.route(
    "/api/disasters/<uuid:disaster_id>/allocation-history",
    methods=["GET"]
)
@government_required
def disaster_allocation_history(client, disaster_id):

    disaster_id = str(disaster_id)

    history = get_allocation_history(
        client,
        disaster_id
    )

    return jsonify({
        "status": "success",
        "disaster_id": disaster_id,
        "total_plans": len(history),
        "allocation_history": history
    }), 200
# API 7: Retrieve a specific allocation plan

@disaster_ai_bp.route(
    "/api/allocation-plans/<uuid:plan_id>",
    methods=["GET"]
)
@government_required
def allocation_plan_details(client, plan_id):

    plan = get_allocation_plan(
        client,
        str(plan_id)
    )

    return jsonify({
        "status": "success",
        "data": plan
    }), 200
# API 8: Submit ground report

@disaster_ai_bp.route(
    "/api/disasters/<uuid:disaster_id>/ground-reports",
    methods=["POST"]
)
@ground_report_user_required
def submit_ground_report(client, user_id, role, disaster_id):

    body = request.get_json(silent=True)

    if not isinstance(body, dict):
        raise ValueError("Invalid request body")

    required_fields = [
        "village_id",
        "affected_population",
        "injured_people",
        "infrastructure_damage",
        "hazard_intensity"
    ]

    for field in required_fields:

        if field not in body or body[field] is None:
            raise ValueError(f"Missing field: {field}")

    report = create_ground_report(
        client=client,
        disaster_id=str(disaster_id),
        village_id=body["village_id"],
        affected_population=body["affected_population"],
        injured_people=body["injured_people"],
        infrastructure_damage=body["infrastructure_damage"],
        hazard_intensity=body["hazard_intensity"],
        description=body.get("description")
    )

    return jsonify({
        "status": "success",
        "message": "Ground report submitted successfully",
        "verification_status": report["status"],
        "data": report
    }), 201
# API 9: Retrieve ground reports

@disaster_ai_bp.route(
    "/api/disasters/<uuid:disaster_id>/ground-reports",
    methods=["GET"]
)
@ground_report_user_required
def retrieve_ground_reports(client, user_id, role, disaster_id):

    query = (
        client.table("ground_reports")
        .select("*")
        .eq("disaster_id", str(disaster_id))
    )

    scope = request.args.get("scope", "all")

    if scope not in ("all", "mine"):
        raise ValueError("Invalid report scope")

    if role == "citizen" or scope == "mine":
        query = query.eq("submitted_by", str(user_id))

    status = request.args.get("status")

    if status is not None:

        if status not in [
            "pending",
            "approved",
            "rejected"
        ]:
            raise ValueError("Invalid report status")

        query = query.eq("status", status)

    reports = (
        query.order("submitted_at", desc=True)
        .order("id", desc=True)
        .execute()
    ).data

    return jsonify({
        "status": "success",
        "disaster_id": str(disaster_id),
        "total_reports": len(reports),
        "ground_reports": reports
    }), 200
# API 10: Government ground report verification

@disaster_ai_bp.route(
    "/api/ground-reports/<uuid:report_id>/verify",
    methods=["POST"]
)
@government_required
def verify_ground_report_api(client, report_id):

    body = request.get_json(silent=True)

    if not isinstance(body, dict):
        raise ValueError("Invalid request body")

    decision = body.get("decision")
    notes = body.get("notes")

    if decision not in ("approved", "rejected"):
        raise ValueError(
            "Decision must be approved or rejected"
        )

    try:

        result = verify_ground_report(
            client=client,
            report_id=str(report_id),
            decision=decision,
            notes=notes
        )

    except APIError as error:

        message = getattr(error, "message", "")
        code = getattr(error, "code", "")

        if code == "42501":
            return jsonify({
                "status": "error",
                "message": "Government authorization required"
            }), 403

        if message == "Ground report not found":
            return jsonify({
                "status": "error",
                "message": message
            }), 404

        if message in (
            "Report already verified",
            "A newer ground report is already approved"
        ):
            return jsonify({
                "status": "error",
                "message": message
            }), 409

        if message in (
            "Disaster is not active",
            "Affected population exceeds village population",
            "Invalid verification decision",
            "Rejection reason is required",
            "Verification notes too long"
        ):
            return jsonify({
                "status": "error",
                "message": message
            }), 400

        raise

    return jsonify(result), 200


# API 11: Read-only village verification

from database.village_verification_service import (
    get_village_verification
)


@disaster_ai_bp.route(
    "/api/disasters/<uuid:disaster_id>/village-verification",
    methods=["GET"]
)
@government_required
def disaster_village_verification(client, disaster_id):

    result = get_village_verification(
        client=client,
        disaster_id=str(disaster_id)
    )

    return jsonify({
        "status": "success",
        "data": result
    }), 200

# Web scheduler (single Flask process, no automatic allocation).
@disaster_ai_bp.route("/api/monitoring/scheduler", methods=["GET"])
@government_required
def web_scheduler_status(client):
    token = request.headers["Authorization"].split()[1]
    owner = str(client.auth.get_user(token).user.id)
    return jsonify({"status": "success", "data": web_scheduler.status(owner)}), 200


@disaster_ai_bp.route("/api/monitoring/scheduler/start", methods=["POST"])
@government_required
def web_scheduler_start(client):
    body = request.get_json(silent=True)
    if not isinstance(body, dict):
        return jsonify({"error": "Valid JSON input required."}), 400
    token = request.headers["Authorization"].split()[1]
    owner = str(client.auth.get_user(token).user.id)
    try:
        data = web_scheduler.start(owner, token, client, body.get("disaster_id"),
                                   body.get("interval_seconds", 300))
    except SchedulerBusy as error:
        return jsonify({"error": str(error)}), 409
    except ValueError as error:
        return jsonify({"error": str(error)}), 400
    return jsonify({"status": "success", "data": data}), 200


@disaster_ai_bp.route("/api/monitoring/scheduler/stop", methods=["POST"])
@government_required
def web_scheduler_stop(client):
    token = request.headers["Authorization"].split()[1]
    owner = str(client.auth.get_user(token).user.id)
    try:
        data = web_scheduler.stop(owner)
    except SchedulerForbidden as error:
        return jsonify({"error": str(error)}), 403
    return jsonify({"status": "success", "data": data}), 200

