from pathlib import Path
import hashlib
import json
import joblib
import numpy as np
import pandas as pd

from ml_engine.training.train_baseline import (
    calculate_metrics
)

# ==================================================
# 1. Configuration
# ==================================================

BASE_DIR = Path(__file__).resolve().parents[1]

DATASET_DIR = BASE_DIR / "datasets" / "training"
MODEL_DIR = BASE_DIR / "models"
RESULT_DIR = BASE_DIR / "evaluation" / "results"

MODEL_PATH = (
    MODEL_DIR / "selected_injury_model.joblib"
)

METADATA_PATH = (
    MODEL_DIR / "selected_injury_model_metadata.json"
)

RESULT_PATH = (
    RESULT_DIR / "final_test_results.json"
)

TARGET = "injured"


# ==================================================
# 2. Verify selected model integrity
# ==================================================

def load_selected_model():

    with open(METADATA_PATH) as file:
        metadata = json.load(file)

    if not metadata["selection_frozen"]:
        raise ValueError("Model selection is not frozen")

    if metadata["test_evaluated"] or RESULT_PATH.exists():
        raise RuntimeError(
            "Final test evaluation already exists. "
            "Review the saved results."
        )

    current_hash = hashlib.sha256(
        MODEL_PATH.read_bytes()
    ).hexdigest()

    if current_hash != metadata["model_sha256"]:
        raise ValueError(
            "Selected model integrity check failed"
        )

    model = joblib.load(MODEL_PATH)

    assert list(model.feature_names_in_) == (
        metadata["features"]
    )

    print("Model integrity verified")
    print(
        "Selected model:",
        metadata["selected_configuration"]
    )

    return model, metadata


# ==================================================
# 3. Load and validate datasets
# ==================================================

def load_datasets(features):

    train = pd.read_csv(
        DATASET_DIR / "train.csv"
    )

    validation = pd.read_csv(
        DATASET_DIR / "validation.csv"
    )

    test = pd.read_csv(
        DATASET_DIR / "test.csv"
    )

    assert len(train) == 1108
    assert len(validation) == 251
    assert len(test) == 303

    assert test["year"].between(2023, 2025).all()

    assert test["record_uid"].is_unique

    assert test["source_record_id"].str.fullmatch(
        r"\d{4}-\d{4}-[A-Z]{3}",
        na=False
    ).all()

    expected_groups = test[
        "source_record_id"
    ].str.replace(
        r"-[A-Z]{3}$",
        "",
        regex=True
    )

    assert expected_groups.eq(
        test["event_group_id"]
    ).all()

    assert set(test["event_group_id"]).isdisjoint(
        train["event_group_id"]
    )

    assert set(test["event_group_id"]).isdisjoint(
        validation["event_group_id"]
    )

    assert set(test["record_uid"]).isdisjoint(
        train["record_uid"]
    )

    assert set(test["record_uid"]).isdisjoint(
        validation["record_uid"]
    )

    assert not test[
        features + [TARGET]
    ].isna().any().any()

    assert test[TARGET].gt(0).all()

    print("\n===== TEST DATASET VALIDATION =====")

    print("Training records:", len(train))
    print("Validation records:", len(validation))
    print("Testing records:", len(test))

    print("Event overlap: None")
    print("Test dataset validation passed")

    return train, validation, test


# ==================================================
# 4. Additional evaluation metrics
# ==================================================

def additional_metrics(actual, predicted):

    actual = np.asarray(actual, dtype=float)
    predicted = np.asarray(predicted, dtype=float)

    errors = predicted - actual

    return {
        "mean_bias": float(errors.mean()),

        "median_absolute_error": float(
            np.median(np.abs(errors))
        ),

        "underestimation_percent": float(
            np.mean(predicted < actual) * 100
        ),

        "overestimation_percent": float(
            np.mean(predicted > actual) * 100
        ),

        "maximum_absolute_error": float(
            np.max(np.abs(errors))
        )
    }


# ==================================================
# 5. Disaster-wise evaluation
# ==================================================

def evaluate_disaster_types(predictions):

    results = []

    for disaster, group in predictions.groupby(
        "disaster_type"
    ):

        actual = group["actual_injuries"]

        predicted = group["predicted_injuries"]

        baseline = group["baseline_prediction"]

        metrics = calculate_metrics(
            actual,
            predicted
        )

        baseline_metrics = calculate_metrics(
            actual,
            baseline
        )

        improvement = (
            100 * (
                baseline_metrics["MAE"]
                - metrics["MAE"]
            ) / baseline_metrics["MAE"]
            if baseline_metrics["MAE"] > 0
            else np.nan
        )

        results.append({
            "disaster_type": disaster,
            "records": len(group),

            **metrics,

            "baseline_MAE": (
                baseline_metrics["MAE"]
            ),

            "MAE_improvement_percent": improvement,

            **additional_metrics(
                actual,
                predicted
            )
        })

    report = pd.DataFrame(results)

    report.to_csv(
        RESULT_DIR / "final_test_disaster_wise.csv",
        index=False
    )

    return report


# ==================================================
# 6. Main independent test evaluation
# ==================================================

def main():

    print("\n===== INDEPENDENT TEST EVALUATION =====")

    model, metadata = load_selected_model()

    features = metadata["features"]

    train, validation, test = load_datasets(
        features
    )

    X_test = test[features]
    y_test = test[TARGET]

    # No fitting or retraining

    raw_predictions = model.predict(X_test)

    if not np.isfinite(raw_predictions).all():
        raise ValueError(
            "Non-finite predictions detected"
        )

    predictions = np.maximum(
        raw_predictions,
        0
    )

    # Median baseline from training data only

    baseline_value = float(
        train[TARGET].median()
    )

    baseline_predictions = np.full(
        len(test),
        baseline_value
    )

    model_metrics = calculate_metrics(
        y_test,
        predictions
    )

    baseline_metrics = calculate_metrics(
        y_test,
        baseline_predictions
    )

    extra_metrics = additional_metrics(
        y_test,
        predictions
    )

    improvement = {}

    for metric in ["MAE", "RMSE", "RMSLE"]:

        improvement[metric] = float(
            100 * (
                baseline_metrics[metric]
                - model_metrics[metric]
            ) / baseline_metrics[metric]
        )

    print("\n===== FINAL TEST PERFORMANCE =====")

    comparison = pd.DataFrame({
        "Metric": list(model_metrics.keys()),

        "Selected_Model": list(
            model_metrics.values()
        ),

        "Median_Baseline": [
            baseline_metrics[key]
            for key in model_metrics
        ]
    })

    print(
        comparison.round(4).to_string(
            index=False
        )
    )

    print("\n===== IMPROVEMENT OVER BASELINE =====")

    for metric, value in improvement.items():
        print(f"{metric}: {value:.4f}%")

    print("\n===== ADDITIONAL METRICS =====")

    for metric, value in extra_metrics.items():
        print(f"{metric}: {value:.4f}")

    # Save individual test predictions

    prediction_report = test[
        [
            "record_uid",
            "source_record_id",
            "event_group_id",
            "disaster_type",
            "country",
            "year",
            "affected_population"
        ]
    ].copy()

    prediction_report["actual_injuries"] = (
        y_test.to_numpy()
    )

    prediction_report["predicted_injuries"] = (
        predictions
    )

    prediction_report["baseline_prediction"] = (
        baseline_predictions
    )

    prediction_report["absolute_error"] = (
        prediction_report["actual_injuries"]
        - prediction_report["predicted_injuries"]
    ).abs()

    prediction_report["prediction_error"] = (
        prediction_report["predicted_injuries"]
        - prediction_report["actual_injuries"]
    )

    prediction_report["country_seen_in_training"] = (
        prediction_report["country"].isin(
            train["country"]
        )
    )

    prediction_report.to_csv(
        RESULT_DIR / "final_test_predictions.csv",
        index=False
    )

    # Disaster-specific performance

    disaster_report = evaluate_disaster_types(
        prediction_report
    )

    print("\n===== DISASTER-WISE TEST PERFORMANCE =====")

    print(
        disaster_report[
            [
                "disaster_type",
                "records",
                "MAE",
                "RMSE",
                "RMSLE",
                "R2",
                "MAE_improvement_percent"
            ]
        ].round(4).to_string(index=False)
    )

    # Extreme prediction errors

    print("\n===== FIVE LARGEST TEST ERRORS =====")

    print(
        prediction_report.nlargest(
            5, "absolute_error"
        )[
            [
                "disaster_type",
                "country",
                "actual_injuries",
                "predicted_injuries",
                "absolute_error"
            ]
        ].round(2).to_string(index=False)
    )

    # Geographical coverage

    unknown = prediction_report[
        ~prediction_report[
            "country_seen_in_training"
        ]
    ]

    india = prediction_report[
        prediction_report["country"] == "India"
    ]

    print("\n===== GEOGRAPHICAL COVERAGE =====")

    print(
        "Unknown country records:",
        len(unknown)
    )

    print(
        "Unknown countries:",
        unknown["country"].nunique()
    )

    print("India test records:", len(india))

    if not india.empty:

        india_metrics = calculate_metrics(
            india["actual_injuries"],
            india["predicted_injuries"]
        )

        print(
            "India test MAE:",
            round(india_metrics["MAE"], 4)
        )

    # Final evaluation summary

    beats_baseline = (
        model_metrics["MAE"]
        < baseline_metrics["MAE"]
    )

    results = {
        "selected_configuration": (
            metadata["selected_configuration"]
        ),

        "model_sha256": metadata["model_sha256"],

        "test_records": len(test),

        "test_period": "2023-2025",

        "model_test_metrics": model_metrics,

        "baseline_test_metrics": baseline_metrics,

        "improvement_percent": improvement,

        "additional_metrics": extra_metrics,

        "unknown_country_records": len(unknown),

        "india_test_records": len(india),

        "beats_baseline_MAE": bool(
            beats_baseline
        ),

        "model_retrained": False,

        "test_evaluated": True,

        "operational_use_approved": False,

        "automatic_resource_allocation": False
    }

    with open(RESULT_PATH, "w") as file:
        json.dump(results, file, indent=4)

    # Update evaluation metadata only

    metadata["test_evaluated"] = True

    metadata["test_records"] = len(test)

    metadata["test_metrics"] = model_metrics

    metadata["baseline_test_metrics"] = (
        baseline_metrics
    )

    metadata["test_MAE_improvement_percent"] = (
        improvement["MAE"]
    )

    metadata["operational_use_approved"] = False

    with open(METADATA_PATH, "w") as file:
        json.dump(metadata, file, indent=4)

    print("\n===== FINAL EVALUATION SUMMARY =====")

    print("Test records evaluated:", len(test))

    print(
        "Beats baseline MAE:",
        beats_baseline
    )

    print("Model retrained: No")
    print("Hyperparameters changed: No")
    print("Existing severity model modified: No")
    print("Operational use approved: No")

    print("\nINDEPENDENT TEST EVALUATION COMPLETED")


if __name__ == "__main__":
    main()