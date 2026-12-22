from pathlib import Path
from functools import lru_cache
from threading import RLock
from copy import deepcopy

import hashlib
import io
import json
import joblib
import pandas as pd


# ==================================================
# 1. File paths and configuration
# ==================================================

BASE_DIR = Path(__file__).resolve().parents[1]

MODEL_PATH = (
    BASE_DIR / "models" /
    "selected_injury_model.joblib"
)

METADATA_PATH = (
    BASE_DIR / "models" /
    "selected_injury_model_metadata.json"
)

TRAINING_PATH = (
    BASE_DIR / "datasets" /
    "training" / "train.csv"
)

EXPECTED_FEATURES = [
    "disaster_type",
    "country",
    "affected_population_log",
    "month_sin",
    "month_cos"
]

SUPPORTED_DISASTERS = [
    "Cyclone",
    "Earthquake",
    "Fire",
    "Flood",
    "Landslide"
]

EXPECTED_MODEL_HASH = (
    "84f2cc0fec403bb77308ba287b450ea9bf"
    "06f10774c534ab9682f0f25a272214"
)

MODEL_LOCK = RLock()


# ==================================================
# 2. Custom model loading exception
# ==================================================

class ModelUnavailableError(RuntimeError):
    pass


# ==================================================
# 3. Read and validate model metadata
# ==================================================

def load_metadata():

    if not METADATA_PATH.is_file():
        raise ModelUnavailableError(
            "Model metadata is unavailable"
        )

    try:

        with open(
            METADATA_PATH,
            encoding="utf-8"
        ) as file:

            metadata = json.load(file)

    except (OSError, ValueError) as error:

        raise ModelUnavailableError(
            "Unable to read model metadata"
        ) from error

    if not isinstance(metadata, dict):

        raise ModelUnavailableError(
            "Invalid model metadata"
        )

    required_fields = [
        "model_name",
        "selected_configuration",
        "algorithm",
        "target",
        "features",
        "model_sha256",
        "selection_frozen",
        "test_evaluated",
        "validation_metrics",
        "test_metrics",
        "limitations",
        "reporting_level",
        "positive_injury_records_only",
        "operational_use_approved",
        "automatic_resource_allocation"
    ]

    for field in required_fields:

        if field not in metadata:

            raise ModelUnavailableError(
                f"Missing metadata field: {field}"
            )

    if metadata["features"] != EXPECTED_FEATURES:

        raise ModelUnavailableError(
            "Unexpected model feature configuration"
        )

    if metadata["selected_configuration"] != (
        "random_forest_log"
    ):

        raise ModelUnavailableError(
            "Unexpected selected model"
        )

    if metadata["target"] != "injured":

        raise ModelUnavailableError(
            "Unexpected prediction target"
        )

    if metadata["selection_frozen"] is not True:

        raise ModelUnavailableError(
            "Model selection is not frozen"
        )

    if metadata["test_evaluated"] is not True:

        raise ModelUnavailableError(
            "Independent evaluation is incomplete"
        )

    if metadata["reporting_level"] != "Country-event":

        raise ModelUnavailableError(
            "Unexpected reporting level"
        )

    if metadata["positive_injury_records_only"] is not True:

        raise ModelUnavailableError(
            "Unexpected target population"
        )

    if metadata["operational_use_approved"] is not False:

        raise ModelUnavailableError(
            "Invalid operational use configuration"
        )

    if metadata["automatic_resource_allocation"] is not False:

        raise ModelUnavailableError(
            "Automatic allocation is prohibited"
        )

    if metadata["model_sha256"] != EXPECTED_MODEL_HASH:

        raise ModelUnavailableError(
            "Unexpected model integrity hash"
        )

    return metadata


# ==================================================
# 4. Verify and load the selected model
# ==================================================

@lru_cache(maxsize=1)
def _load_model_bundle():

    metadata = load_metadata()

    if not MODEL_PATH.is_file():

        raise ModelUnavailableError(
            "Selected model file is unavailable"
        )

    try:

        model_bytes = MODEL_PATH.read_bytes()

        current_hash = hashlib.sha256(
            model_bytes
        ).hexdigest()

    except OSError as error:

        raise ModelUnavailableError(
            "Unable to read selected model"
        ) from error

    if current_hash != EXPECTED_MODEL_HASH:

        raise ModelUnavailableError(
            "Model integrity verification failed"
        )

    try:

        model = joblib.load(
            io.BytesIO(model_bytes)
        )

    except Exception as error:

        raise ModelUnavailableError(
            "Unable to load selected model"
        ) from error

    if not hasattr(model, "predict"):

        raise ModelUnavailableError(
            "Invalid prediction model"
        )

    if not hasattr(model, "feature_names_in_"):

        raise ModelUnavailableError(
            "Model feature information unavailable"
        )

    if list(model.feature_names_in_) != EXPECTED_FEATURES:

        raise ModelUnavailableError(
            "Model input features do not match"
        )

    return model, metadata


# ==================================================
# 5. Public model access functions
# ==================================================

def get_model():

    with MODEL_LOCK:

        model, _ = _load_model_bundle()

        return model


def get_model_metadata():

    with MODEL_LOCK:

        _, metadata = _load_model_bundle()

        return deepcopy(metadata)


# ==================================================
# 6. Retrieve training dataset information
# ==================================================

@lru_cache(maxsize=1)
def _load_training_options():

    if not TRAINING_PATH.is_file():

        raise ModelUnavailableError(
            "Training reference dataset unavailable"
        )

    try:

        train = pd.read_csv(
            TRAINING_PATH
        )

    except Exception as error:

        raise ModelUnavailableError(
            "Unable to read training reference dataset"
        ) from error

    required_columns = [
        "disaster_type",
        "country",
        "affected_population",
        "injured"
    ]

    if not set(required_columns).issubset(
        train.columns
    ):

        raise ModelUnavailableError(
            "Invalid training reference dataset"
        )

    if len(train) != 1108:

        raise ModelUnavailableError(
            "Unexpected training dataset size"
        )

    if train[required_columns].isna().any().any():

        raise ModelUnavailableError(
            "Incomplete training reference dataset"
        )

    if set(train["disaster_type"]) != set(
        SUPPORTED_DISASTERS
    ):

        raise ModelUnavailableError(
            "Unexpected disaster categories"
        )

    countries = sorted(
        train["country"].unique().tolist()
    )

    disaster_statistics = {}

    for disaster, group in train.groupby(
        "disaster_type"
    ):

        disaster_statistics[disaster] = {

            "training_records": len(group),

            "minimum_affected_population": int(
                group["affected_population"].min()
            ),

            "maximum_affected_population": int(
                group["affected_population"].max()
            ),

            "median_affected_population": float(
                group["affected_population"].median()
            ),

            "median_reported_injuries": float(
                group["injured"].median()
            ),

            "maximum_reported_injuries": int(
                group["injured"].max()
            )
        }

    country_disaster_records = {}

    for (country, disaster), group in train.groupby(
        ["country", "disaster_type"]
    ):

        country_disaster_records.setdefault(
            country, {}
        )[disaster] = len(group)

    return {

        "disaster_types": SUPPORTED_DISASTERS.copy(),

        "countries": countries,

        "country_count": len(countries),

        "training_records": len(train),

        "minimum_affected_population": int(
            train["affected_population"].min()
        ),

        "maximum_affected_population": int(
            train["affected_population"].max()
        ),

        "disaster_statistics": disaster_statistics,

        "country_disaster_records": (
            country_disaster_records
        )
    }


def get_training_options():

    with MODEL_LOCK:

        return deepcopy(
            _load_training_options()
        )


# ==================================================
# 7. Model availability and status
# ==================================================

def get_model_status():

    metadata = get_model_metadata()

    options = get_training_options()

    return {

        "available": True,

        "integrity_verified_at_load": True,

        "model_name": metadata["model_name"],

        "configuration": (
            metadata["selected_configuration"]
        ),

        "algorithm": metadata["algorithm"],

        "dataset_source": metadata["dataset_source"],

        "reporting_level": metadata["reporting_level"],

        "training_records": options["training_records"],

        "supported_disasters": len(
            options["disaster_types"]
        ),

        "training_countries": options["country_count"],

        "test_evaluated": True,

        "experimental": True,

        "operational_use_approved": False,

        "automatic_resource_allocation": False,

        "test_R2": metadata["test_metrics"]["R2"]
    }