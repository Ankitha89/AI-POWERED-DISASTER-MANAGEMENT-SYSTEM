from pathlib import Path
import time
import json
import joblib
import numpy as np
import pandas as pd

from sklearn.compose import (
    ColumnTransformer,
    TransformedTargetRegressor
)

from sklearn.preprocessing import OneHotEncoder
from sklearn.pipeline import Pipeline
from sklearn.tree import DecisionTreeRegressor

from sklearn.ensemble import (
    RandomForestRegressor,
    GradientBoostingRegressor
)

from xgboost import XGBRegressor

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

MODEL_DIR.mkdir(parents=True, exist_ok=True)
RESULT_DIR.mkdir(parents=True, exist_ok=True)

RANDOM_STATE = 42

TARGET = "injured"

CATEGORICAL_FEATURES = [
    "disaster_type",
    "country"
]

NUMERICAL_FEATURES = [
    "affected_population_log",
    "month_sin",
    "month_cos"
]

FEATURE_COLUMNS = (
    CATEGORICAL_FEATURES
    + NUMERICAL_FEATURES
)


# ==================================================
# 2. Load training and validation datasets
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
        y_validation,
        validation
    )


# ==================================================
# 3. Preprocessing pipeline
# ==================================================

def create_preprocessor():

    return ColumnTransformer(
        transformers=[
            (
                "categorical",
                OneHotEncoder(
                    handle_unknown="ignore",
                    sparse_output=False
                ),
                CATEGORICAL_FEATURES
            ),
            (
                "numerical",
                "passthrough",
                NUMERICAL_FEATURES
            )
        ],
        remainder="drop"
    )


# ==================================================
# 4. ML algorithms
# ==================================================

def create_models():

    return {

        "decision_tree": DecisionTreeRegressor(
            max_depth=6,
            min_samples_split=10,
            min_samples_leaf=5,
            random_state=RANDOM_STATE
        ),

        "random_forest": RandomForestRegressor(
            n_estimators=300,
            max_depth=10,
            min_samples_leaf=3,
            random_state=RANDOM_STATE,
            n_jobs=-1
        ),

        "gradient_boosting": GradientBoostingRegressor(
            n_estimators=200,
            learning_rate=0.05,
            max_depth=3,
            min_samples_leaf=5,
            subsample=0.8,
            random_state=RANDOM_STATE
        ),

        "xgboost": XGBRegressor(
            objective="reg:squarederror",
            n_estimators=300,
            learning_rate=0.05,
            max_depth=4,
            min_child_weight=5,
            subsample=0.8,
            colsample_bytree=0.8,
            reg_alpha=0.1,
            reg_lambda=1.0,
            random_state=RANDOM_STATE,
            n_jobs=4,
            tree_method="hist",
            verbosity=0
        )
    }


# ==================================================
# 5. Build model pipeline
# ==================================================

def build_pipeline(estimator, target_transform):

    pipeline = Pipeline([
        (
            "preprocessor",
            create_preprocessor()
        ),
        (
            "regressor",
            estimator
        )
    ])

    if target_transform == "log":

        return TransformedTargetRegressor(
            regressor=pipeline,
            func=np.log1p,
            inverse_func=np.expm1
        )

    return pipeline


# ==================================================
# 6. Train and evaluate individual model
# ==================================================

def train_model(
    model_name,
    estimator,
    target_transform,
    X_train,
    y_train,
    X_validation,
    y_validation,
    validation
):

    configuration = (
        f"{model_name}_{target_transform}"
    )

    print(f"\n===== {configuration.upper()} =====")

    model = build_pipeline(
        estimator,
        target_transform
    )

    start_time = time.perf_counter()

    model.fit(X_train, y_train)

    training_time = (
        time.perf_counter() - start_time
    )

    train_predictions = np.maximum(
        model.predict(X_train),
        0
    )

    validation_predictions = np.maximum(
        model.predict(X_validation),
        0
    )

    train_metrics = calculate_metrics(
        y_train,
        train_predictions
    )

    validation_metrics = calculate_metrics(
        y_validation,
        validation_predictions
    )

    print(
        f"Training time: {training_time:.3f} seconds"
    )

    print("\nTraining metrics:")

    for metric, value in train_metrics.items():
        print(f"{metric}: {value:.4f}")

    print("\nValidation metrics:")

    for metric, value in validation_metrics.items():
        print(f"{metric}: {value:.4f}")

    # Save complete fitted pipeline

    model_path = (
        MODEL_DIR / f"{configuration}.joblib"
    )

    joblib.dump(model, model_path)

    # Save validation predictions

    predictions = validation[
        [
            "record_uid",
            "disaster_type",
            "country",
            "year"
        ]
    ].copy()

    predictions["actual_injuries"] = (
        y_validation.to_numpy()
    )

    predictions["predicted_injuries"] = (
        validation_predictions
    )

    predictions["absolute_error"] = (
        predictions["actual_injuries"]
        - predictions["predicted_injuries"]
    ).abs()

    predictions.to_csv(
        RESULT_DIR / f"{configuration}_predictions.csv",
        index=False
    )

    return {

        "model": model_name,

        "configuration": configuration,

        "target_transform": target_transform,

        "training_time_seconds": training_time,

        "train_MAE": train_metrics["MAE"],
        "train_RMSE": train_metrics["RMSE"],
        "train_RMSLE": train_metrics["RMSLE"],
        "train_R2": train_metrics["R2"],

        "validation_MAE": validation_metrics["MAE"],
        "validation_RMSE": validation_metrics["RMSE"],
        "validation_RMSLE": validation_metrics["RMSLE"],
        "validation_R2": validation_metrics["R2"],

        "model_file": str(model_path)
    }


# ==================================================
# 7. Compare with baseline
# ==================================================

def compare_with_baseline(results):

    baseline_path = (
        RESULT_DIR / "baseline_results.json"
    )

    with open(baseline_path) as file:
        baseline = json.load(file)

    baseline_mae = (
        baseline["validation_metrics"]["MAE"]
    )

    baseline_rmsle = (
        baseline["validation_metrics"]["RMSLE"]
    )

    results["MAE_improvement_percent"] = (
        (
            baseline_mae
            - results["validation_MAE"]
        ) / baseline_mae * 100
    )

    results["RMSLE_improvement_percent"] = (
        (
            baseline_rmsle
            - results["validation_RMSLE"]
        ) / baseline_rmsle * 100
    )

    results["beats_baseline_MAE"] = (
        results["validation_MAE"] < baseline_mae
    )

    results["beats_baseline_RMSLE"] = (
        results["validation_RMSLE"] < baseline_rmsle
    )

    return results


# ==================================================
# 8. Main training pipeline
# ==================================================

def main():

    print("\n===== ML MODEL TRAINING =====")

    (
        X_train,
        y_train,
        X_validation,
        y_validation,
        validation
    ) = load_datasets()

    all_results = []

    for target_transform in ["original", "log"]:

        models = create_models()

        for model_name, estimator in models.items():

            result = train_model(
                model_name,
                estimator,
                target_transform,
                X_train,
                y_train,
                X_validation,
                y_validation,
                validation
            )

            all_results.append(result)

    results = pd.DataFrame(all_results)

    results = compare_with_baseline(results)

    results = results.sort_values(
        by=[
            "validation_MAE",
            "validation_RMSLE"
        ],
        ascending=True
    )

    results.to_csv(
        RESULT_DIR / "model_comparison.csv",
        index=False
    )

    print("\n===== FINAL MODEL COMPARISON =====")

    display_columns = [
        "configuration",
        "validation_MAE",
        "validation_RMSE",
        "validation_RMSLE",
        "validation_R2",
        "MAE_improvement_percent",
        "RMSLE_improvement_percent"
    ]

    print(
        results[display_columns]
        .round(4)
        .to_string(index=False)
    )

    print("\n===== BASELINE COMPARISON =====")

    print(
        results[
            [
                "configuration",
                "beats_baseline_MAE",
                "beats_baseline_RMSLE"
            ]
        ].to_string(index=False)
    )

    best = results.iloc[0]

    print("\n===== CURRENT BEST BY VALIDATION MAE =====")

    print("Model:", best["configuration"])
    print("MAE:", best["validation_MAE"])
    print("RMSE:", best["validation_RMSE"])
    print("RMSLE:", best["validation_RMSLE"])
    print("R2:", best["validation_R2"])

    print("\n===== TRAINING SUMMARY =====")

    print("Configurations trained:", len(results))
    print("Test dataset evaluated: No")
    print("Final model selected: No")
    print("Existing severity model modified: No")

    print("\nALL MODEL TRAINING COMPLETED")


if __name__ == "__main__":
    main()