import math

import numpy as np
import pandas as pd

from ml_engine.services.model_loader import (
    get_model,
    get_model_metadata,
    get_training_options,
    EXPECTED_FEATURES,
    ModelUnavailableError
)


# ==================================================
# 1. Prediction configuration
# ==================================================

REQUIRED_FIELDS = {
    "disaster_type",
    "country",
    "affected_population",
    "month"
}

MAX_AFFECTED_POPULATION = 150_000_000

MIN_COUNTRY_DISASTER_RECORDS = 10

MIN_DISASTER_RECORDS = 50


# ==================================================
# 2. Custom validation exception
# ==================================================

class PredictionValidationError(ValueError):
    pass


# ==================================================
# 3. Validate prediction input
# ==================================================

def validate_prediction_input(payload):

    if not isinstance(payload, dict):

        raise PredictionValidationError(
            "Request body must be a JSON object"
        )

    missing = REQUIRED_FIELDS - set(payload)

    if missing:

        raise PredictionValidationError(
            "Missing required fields: "
            + ", ".join(sorted(missing))
        )

    unexpected = set(payload) - REQUIRED_FIELDS

    if unexpected:

        raise PredictionValidationError(
            "Unsupported fields: "
            + ", ".join(sorted(unexpected))
        )

    disaster_type = payload["disaster_type"]

    country = payload["country"]

    affected_population = payload[
        "affected_population"
    ]

    month = payload["month"]

    options = get_training_options()

    # Validate disaster type

    if not isinstance(disaster_type, str):

        raise PredictionValidationError(
            "Disaster type must be a string"
        )

    disaster_type = disaster_type.strip()

    if disaster_type not in options["disaster_types"]:

        raise PredictionValidationError(
            "Unsupported disaster type"
        )

    # Validate country

    if not isinstance(country, str):

        raise PredictionValidationError(
            "Country must be a string"
        )

    country = country.strip()

    if country not in options["countries"]:

        raise PredictionValidationError(
            "Country is not represented in training data"
        )

    # Validate affected population

    if type(affected_population) is not int:

        raise PredictionValidationError(
            "Affected population must be an integer"
        )

    if not (
        1 <= affected_population
        <= MAX_AFFECTED_POPULATION
    ):

        raise PredictionValidationError(
            "Affected population must be between "
            "1 and 150000000"
        )

    # Validate month

    if type(month) is not int:

        raise PredictionValidationError(
            "Month must be an integer"
        )

    if not 1 <= month <= 12:

        raise PredictionValidationError(
            "Month must be between 1 and 12"
        )

    return {
        "disaster_type": disaster_type,
        "country": country,
        "affected_population": affected_population,
        "month": month
    }


# ==================================================
# 4. Transform input features
# ==================================================

def prepare_prediction_features(data):

    month_angle = (
        2 * math.pi * (data["month"] - 1) / 12
    )

    features = {

        "disaster_type": data["disaster_type"],

        "country": data["country"],

        "affected_population_log": float(
            np.log1p(
                data["affected_population"]
            )
        ),

        "month_sin": math.sin(month_angle),

        "month_cos": math.cos(month_angle)
    }

    return pd.DataFrame(
        [features],
        columns=EXPECTED_FEATURES
    )


# ==================================================
# 5. Assess training data coverage
# ==================================================

def assess_data_coverage(data):

    options = get_training_options()

    disaster = data["disaster_type"]

    country = data["country"]

    population = data["affected_population"]

    statistics = options[
        "disaster_statistics"
    ][disaster]

    country_records = options[
        "country_disaster_records"
    ].get(country, {})

    matching_records = country_records.get(
        disaster, 0
    )

    country_total = sum(
        country_records.values()
    )

    minimum = statistics[
        "minimum_affected_population"
    ]

    maximum = statistics[
        "maximum_affected_population"
    ]

    within_range = (
        minimum <= population <= maximum
    )

    warnings = []

    # Country-disaster combination coverage

    if matching_records == 0:

        warnings.append(
            "No training records exist for this "
            "country and disaster combination."
        )

    elif matching_records < MIN_COUNTRY_DISASTER_RECORDS:

        warnings.append(
            f"Only {matching_records} training records "
            "exist for this country and disaster "
            "combination."
        )

    # Disaster category coverage

    if statistics["training_records"] < MIN_DISASTER_RECORDS:

        warnings.append(
            "Limited training records are available "
            "for this disaster category."
        )

    # Affected population coverage

    if not within_range:

        warnings.append(
            "Affected population is outside the "
            "observed training range for this "
            "disaster category."
        )

    # Descriptive coverage label only

    if matching_records == 0 or not within_range:

        coverage_level = "very_limited"

    elif (
        matching_records < MIN_COUNTRY_DISASTER_RECORDS
        or statistics["training_records"]
        < MIN_DISASTER_RECORDS
    ):

        coverage_level = "limited"

    else:

        coverage_level = "within_reference_coverage"

    return {

        "coverage_level": coverage_level,

        "country_training_records": country_total,

        "country_disaster_training_records": (
            matching_records
        ),

        "disaster_training_records": (
            statistics["training_records"]
        ),

        "minimum_affected_population": minimum,

        "maximum_affected_population": maximum,

        "within_disaster_population_range": (
            within_range
        ),

        "historical_disaster_median_injuries": (
            statistics["median_reported_injuries"]
        ),

        "historical_disaster_maximum_injuries": (
            statistics["maximum_reported_injuries"]
        ),

        "coverage_is_prediction_confidence": False,

        "warnings": warnings
    }


# ==================================================
# 6. Generate experimental prediction
# ==================================================

def predict_historical_injuries(payload):

    # Validate and transform input

    data = validate_prediction_input(payload)

    features = prepare_prediction_features(data)

    coverage = assess_data_coverage(data)

    # Load integrity-verified model

    model = get_model()

    metadata = get_model_metadata()

    # Generate prediction

    try:

        predictions = model.predict(features)

        if len(predictions) != 1:

            raise ModelUnavailableError(
                "Unexpected prediction result"
            )

        prediction = float(predictions[0])

    except Exception as error:

        raise ModelUnavailableError(
            "Model prediction failed"
        ) from error

    if not math.isfinite(prediction):

        raise ModelUnavailableError(
            "Model produced a non-finite prediction"
        )

    prediction = max(0.0, prediction)

    # Permanent model limitations

    warnings = [

        "Experimental historical country-event "
        "estimation only.",

        "The model was trained only on records "
        "with positive reported injury counts.",

        "Affected population represents EM-DAT "
        "No. Affected, not Total Affected or "
        "verified village population.",

        "The model is not validated for early "
        "disaster forecasting or individual villages.",

        "Extreme disaster injury counts may be "
        "substantially underestimated.",

        "Independent test R2 is approximately "
        "0.0155, indicating weak generalization.",

        "Do not use this estimate for medical "
        "planning, severity classification or "
        "resource allocation."
    ]

    warnings.extend(
        coverage["warnings"]
    )

    if data["country"] == "India":

        warnings.append(
            "India has only 14 training records "
            "and 5 independent test records."
        )

    # Construct response

    return {

        "status": "success",

        "analysis_type": (
            "experimental_historical_injury_estimation"
        ),

        "input": data,

        "prediction": {

            "estimated_injuries": round(
                prediction, 2
            ),

            "estimated_injuries_rounded": int(
                round(prediction)
            ),

            "prediction_interval": None,

            "confidence_score": None
        },

        "data_coverage": coverage,

        "model": {

            "name": metadata["model_name"],

            "algorithm": metadata["algorithm"],

            "configuration": (
                metadata["selected_configuration"]
            ),

            "dataset_source": metadata["dataset_source"],

            "reporting_level": (
                metadata["reporting_level"]
            ),

            "training_records": (
                metadata["training_records"]
            ),

            "training_period": (
                metadata["training_period"]
            ),

            "test_period": metadata["test_period"],

            "test_records": metadata["test_records"],

            "test_metrics": metadata["test_metrics"]
        },

        "warnings": warnings,

        "experimental": True,

        "operational_use_approved": False,

        "automatic_resource_allocation": False,

        "severity_assessment_modified": False,

        "database_updated": False
    }