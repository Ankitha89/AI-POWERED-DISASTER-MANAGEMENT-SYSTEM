from pathlib import Path
import json
import joblib
import numpy as np
import pandas as pd

from sklearn.dummy import DummyRegressor

from sklearn.metrics import (
    mean_absolute_error,
    mean_squared_error,
    mean_squared_log_error,
    r2_score
)

# ==================================================
# 1. File paths
# ==================================================

BASE_DIR = Path(__file__).resolve().parents[1]

DATASET_DIR = BASE_DIR / "datasets" / "training"
MODEL_DIR = BASE_DIR / "models"
EVALUATION_DIR = BASE_DIR / "evaluation" / "results"

MODEL_DIR.mkdir(parents=True, exist_ok=True)
EVALUATION_DIR.mkdir(parents=True, exist_ok=True)

TARGET = "injured"

FEATURE_COLUMNS = [
    "disaster_type",
    "country",
    "affected_population",
    "affected_population_log",
    "month_sin",
    "month_cos"
]


# ==================================================
# 2. Load datasets
# ==================================================

def load_datasets():

    train = pd.read_csv(
        DATASET_DIR / "train.csv"
    )

    validation = pd.read_csv(
        DATASET_DIR / "validation.csv"
    )

    X_train = train[FEATURE_COLUMNS]
    y_train = train[TARGET]

    X_validation = validation[FEATURE_COLUMNS]
    y_validation = validation[TARGET]

    print("Training records:", len(train))
    print("Validation records:", len(validation))

    return (
        X_train,
        y_train,
        X_validation,
        y_validation
    )


# ==================================================
# 3. Evaluation metrics
# ==================================================

def calculate_metrics(y_true, y_pred):

    y_pred = np.maximum(
        np.asarray(y_pred, dtype=float),
        0
    )

    return {
        "MAE": float(
            mean_absolute_error(y_true, y_pred)
        ),

        "RMSE": float(
            np.sqrt(
                mean_squared_error(y_true, y_pred)
            )
        ),

        "RMSLE": float(
            np.sqrt(
                mean_squared_log_error(
                    y_true, y_pred
                )
            )
        ),

        "R2": float(
            r2_score(y_true, y_pred)
        )
    }


# ==================================================
# 4. Train baseline model
# ==================================================

def main():

    print("\n===== BASELINE MODEL TRAINING =====")

    (
        X_train,
        y_train,
        X_validation,
        y_validation
    ) = load_datasets()

    model = DummyRegressor(
        strategy="median"
    )

    model.fit(X_train, y_train)

    train_predictions = model.predict(X_train)

    validation_predictions = model.predict(
        X_validation
    )

    train_metrics = calculate_metrics(
        y_train,
        train_predictions
    )

    validation_metrics = calculate_metrics(
        y_validation,
        validation_predictions
    )

    print("\n===== BASELINE PREDICTION =====")

    print(
        "Training median injuries:",
        y_train.median()
    )

    print(
        "Baseline predicted injuries:",
        validation_predictions[0]
    )

    print("\n===== TRAINING METRICS =====")

    for metric, value in train_metrics.items():
        print(f"{metric}: {value:.4f}")

    print("\n===== VALIDATION METRICS =====")

    for metric, value in validation_metrics.items():
        print(f"{metric}: {value:.4f}")

    # Save baseline model

    model_path = (
        MODEL_DIR / "injury_baseline.joblib"
    )

    joblib.dump(model, model_path)

    # Save evaluation results

    results = {
        "model": "Median Baseline",
        "target": TARGET,
        "strategy": "median",
        "training_records": len(X_train),
        "validation_records": len(X_validation),
        "baseline_prediction": float(
            y_train.median()
        ),
        "training_metrics": train_metrics,
        "validation_metrics": validation_metrics,
        "test_evaluated": False
    }

    results_path = (
        EVALUATION_DIR / "baseline_results.json"
    )

    with open(results_path, "w") as file:
        json.dump(results, file, indent=4)

    # Save validation predictions

    predictions = pd.DataFrame({
        "actual_injuries": y_validation.to_numpy(),
        "predicted_injuries": validation_predictions
    })

    predictions["absolute_error"] = (
        predictions["actual_injuries"]
        - predictions["predicted_injuries"]
    ).abs()

    predictions.to_csv(
        EVALUATION_DIR / "baseline_predictions.csv",
        index=False
    )

    print("\n===== SAVED FILES =====")

    print("Model:", model_path)
    print("Results:", results_path)

    print("\nTest dataset evaluated: No")
    print("Existing severity model modified: No")

    print("\nBASELINE TRAINING COMPLETED")


if __name__ == "__main__":
    main()