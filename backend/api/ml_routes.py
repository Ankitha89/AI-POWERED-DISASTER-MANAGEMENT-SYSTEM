from functools import wraps

from flask import (
    Blueprint,
    request,
    jsonify,
    current_app
)

from api.disaster_ai_routes import (
    government_required
)

from ml_engine.services.model_loader import (
    get_model_status,
    get_model_metadata,
    get_training_options,
    ModelUnavailableError
)

from ml_engine.services.prediction_service import (
    predict_historical_injuries,
    PredictionValidationError
)


# ==================================================
# 1. ML Blueprint
# ==================================================

ml_bp = Blueprint(
    "ml",
    __name__,
    url_prefix="/api/ml"
)


# ==================================================
# 2. ML-specific error handling
# ==================================================

def handle_ml_errors(function):

    @wraps(function)
    def wrapper(*args, **kwargs):

        try:

            return function(*args, **kwargs)

        except PredictionValidationError as error:

            return jsonify({

                "status": "error",

                "error": str(error)

            }), 400

        except ModelUnavailableError:

            current_app.logger.exception(
                "ML model unavailable"
            )

            return jsonify({

                "status": "error",

                "error": (
                    "Experimental ML service "
                    "is currently unavailable"
                )

            }), 503

        except Exception:

            current_app.logger.exception(
                "Unexpected ML service error"
            )

            return jsonify({

                "status": "error",

                "error": "ML service failed"

            }), 500

    return wrapper


# ==================================================
# 3. Disable caching of authenticated responses
# ==================================================

@ml_bp.after_request
def prevent_response_caching(response):

    response.headers["Cache-Control"] = "no-store"

    return response


# ==================================================
# 4. API 1: Model status
# ==================================================

@ml_bp.route("/status", methods=["GET"])
@government_required
@handle_ml_errors
def ml_status(client):

    status = get_model_status()

    return jsonify({

        "status": "success",

        "data": status

    }), 200


# ==================================================
# 5. API 2: Model metadata
# ==================================================

@ml_bp.route("/metadata", methods=["GET"])
@government_required
@handle_ml_errors
def ml_metadata(client):

    metadata = get_model_metadata()

    public_metadata = {

        "model_name": metadata["model_name"],

        "algorithm": metadata["algorithm"],

        "configuration": (
            metadata["selected_configuration"]
        ),

        "target": metadata["target"],

        "target_transform": (
            metadata["target_transform"]
        ),

        "features": metadata["features"],

        "dataset_source": metadata["dataset_source"],

        "reporting_level": metadata["reporting_level"],

        "training_records": (
            metadata["training_records"]
        ),

        "validation_records": (
            metadata["validation_records"]
        ),

        "test_records": metadata["test_records"],

        "training_period": (
            metadata["training_period"]
        ),

        "validation_period": (
            metadata["validation_period"]
        ),

        "test_period": metadata["test_period"],

        "positive_injury_records_only": True,

        "selection_frozen": True,

        "test_evaluated": True,

        "limitations": metadata["limitations"],

        "experimental": True,

        "operational_use_approved": False,

        "automatic_resource_allocation": False
    }

    return jsonify({

        "status": "success",

        "data": public_metadata

    }), 200


# ==================================================
# 6. API 3: Model performance
# ==================================================

@ml_bp.route("/performance", methods=["GET"])
@government_required
@handle_ml_errors
def ml_performance(client):

    metadata = get_model_metadata()

    performance = {

        "model_name": metadata["model_name"],

        "algorithm": metadata["algorithm"],

        "selection_metric": (
            metadata["selection_metric"]
        ),

        "validation": {

            "period": metadata["validation_period"],

            "records": metadata["validation_records"],

            "model_metrics": (
                metadata["validation_metrics"]
            ),

            "baseline_metrics": (
                metadata["baseline_validation_metrics"]
            ),

            "MAE_improvement_percent": (
                metadata["MAE_improvement_percent"]
            )
        },

        "test": {

            "period": metadata["test_period"],

            "records": metadata["test_records"],

            "model_metrics": metadata["test_metrics"],

            "baseline_metrics": (
                metadata["baseline_test_metrics"]
            ),

            "MAE_improvement_percent": (
                metadata["test_MAE_improvement_percent"]
            )
        },

        "metric_definitions": {

            "MAE": "Mean Absolute Error",

            "RMSE": "Root Mean Squared Error",

            "RMSLE": (
                "Root Mean Squared Logarithmic Error"
            ),

            "R2": "Coefficient of Determination"
        },

        "performance_warning": (
            "Independent test performance indicates "
            "weak generalization. R2 is not "
            "prediction accuracy."
        ),

        "experimental": True,

        "operational_use_approved": False
    }

    return jsonify({

        "status": "success",

        "data": performance

    }), 200


# ==================================================
# 7. API 4: Supported prediction options
# ==================================================

@ml_bp.route("/options", methods=["GET"])
@government_required
@handle_ml_errors
def ml_options(client):

    # Ensure the selected model is available

    get_model_status()

    options = get_training_options()

    options["months"] = [

        {"value": 1, "label": "January"},
        {"value": 2, "label": "February"},
        {"value": 3, "label": "March"},
        {"value": 4, "label": "April"},
        {"value": 5, "label": "May"},
        {"value": 6, "label": "June"},
        {"value": 7, "label": "July"},
        {"value": 8, "label": "August"},
        {"value": 9, "label": "September"},
        {"value": 10, "label": "October"},
        {"value": 11, "label": "November"},
        {"value": 12, "label": "December"}
    ]

    options["input_constraints"] = {

        "minimum_affected_population": 1,

        "maximum_affected_population": 150000000,

        "minimum_month": 1,

        "maximum_month": 12,

        "population_must_be_integer": True,

        "country_must_be_in_training_data": True
    }

    options["input_definition"] = (

        "Reported affected population refers to "
        "EM-DAT No. Affected, not Total Affected "
        "or verified village population."
    )

    options["experimental"] = True

    options["operational_use_approved"] = False

    return jsonify({

        "status": "success",

        "data": options

    }), 200


# ==================================================
# 8. API 5: Experimental injury prediction
# ==================================================

@ml_bp.route("/predict", methods=["POST"])
@government_required
@handle_ml_errors
def ml_predict(client):

    if not request.is_json:

        return jsonify({

            "status": "error",

            "error": "Content-Type must be application/json"

        }), 415

    payload = request.get_json(silent=True)

    if not isinstance(payload, dict):

        raise PredictionValidationError(
            "Request body must be a valid JSON object"
        )

    result = predict_historical_injuries(
        payload
    )

    return jsonify(result), 200