from pathlib import Path
import json
import time
import joblib
import numpy as np
import pandas as pd

from sklearn.model_selection import RandomizedSearchCV

from ml_engine.training.train_models import (
    create_models,
    build_pipeline,
    FEATURE_COLUMNS
)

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
N_ITER = 20
TARGET = "injured"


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

    train = train.sort_values(
        ["year", "month", "event_group_id"]
    ).reset_index(drop=True)

    validation = validation.reset_index(drop=True)

    print("Training records:", len(train))
    print("Validation records:", len(validation))

    return train, validation


# ==================================================
# 3. Chronological cross-validation
# ==================================================

def create_cv_folds(train):

    periods = [
        (2000, 2007, 2008, 2010),
        (2000, 2010, 2011, 2013),
        (2000, 2013, 2014, 2016),
        (2000, 2016, 2017, 2019)
    ]

    folds = []

    print("\n===== CHRONOLOGICAL CV FOLDS =====")

    for number, period in enumerate(periods, 1):

        train_start, train_end, val_start, val_end = period

        train_mask = train["year"].between(
            train_start, train_end
        )

        val_mask = train["year"].between(
            val_start, val_end
        )

        train_events = set(
            train.loc[train_mask, "event_group_id"]
        )

        val_events = set(
            train.loc[val_mask, "event_group_id"]
        )

        overlap = train_events & val_events

        if overlap:

            train_mask &= ~train[
                "event_group_id"
            ].isin(overlap)

            val_mask &= ~train[
                "event_group_id"
            ].isin(overlap)

        train_indices = np.flatnonzero(
            train_mask.to_numpy()
        )

        val_indices = np.flatnonzero(
            val_mask.to_numpy()
        )

        if not len(train_indices) or not len(val_indices):
            raise ValueError(
                f"Empty dataset in fold {number}"
            )

        assert set(
            train.iloc[train_indices]["event_group_id"]
        ).isdisjoint(
            train.iloc[val_indices]["event_group_id"]
        )

        assert (
            train.iloc[train_indices]["year"].max()
            < train.iloc[val_indices]["year"].min()
        )

        folds.append(
            (train_indices, val_indices)
        )

        print(f"\nFold {number}")

        print(
            f"Training: {train_start}-{train_end}",
            f"({len(train_indices)} records)"
        )

        print(
            f"Validation: {val_start}-{val_end}",
            f"({len(val_indices)} records)"
        )

        print(
            "Overlapping event groups excluded:",
            len(overlap)
        )

    return folds


# ==================================================
# 4. Hyperparameter search spaces
# ==================================================

def get_parameter_spaces():

    return {

        "random_forest": {

            "n_estimators": [
                100, 200, 300, 500
            ],

            "max_depth": [
                4, 6, 8, 10, 15, None
            ],

            "min_samples_split": [
                2, 5, 10, 15, 20
            ],

            "min_samples_leaf": [
                1, 2, 3, 5, 8, 10
            ],

            "max_features": [
                "sqrt", "log2", 0.5, 0.8, 1.0
            ]
        },

        "gradient_boosting": {

            "n_estimators": [
                100, 150, 200, 300, 500
            ],

            "learning_rate": [
                0.01, 0.03, 0.05, 0.1
            ],

            "max_depth": [
                2, 3, 4, 5
            ],

            "min_samples_leaf": [
                3, 5, 8, 10, 15
            ],

            "subsample": [
                0.6, 0.8, 1.0
            ]
        },

        "xgboost": {

            "n_estimators": [
                100, 200, 300, 500
            ],

            "learning_rate": [
                0.01, 0.03, 0.05, 0.1
            ],

            "max_depth": [
                2, 3, 4, 5, 6
            ],

            "min_child_weight": [
                1, 3, 5, 7, 10
            ],

            "subsample": [
                0.6, 0.8, 1.0
            ],

            "colsample_bytree": [
                0.5, 0.7, 0.8, 1.0
            ],

            "reg_alpha": [
                0, 0.01, 0.1, 0.5, 1.0
            ],

            "reg_lambda": [
                0.5, 1.0, 2.0, 5.0
            ]
        }
    }


# ==================================================
# 5. Custom scoring
# ==================================================

def negative_mae(estimator, X, y):

    predictions = np.maximum(
        estimator.predict(X),
        0
    )

    return -float(
        np.mean(
            np.abs(
                np.asarray(y) - predictions
            )
        )
    )


# ==================================================
# 6. Tune individual model
# ==================================================

def tune_model(
    model_name,
    estimator,
    parameter_space,
    train,
    validation,
    folds
):

    print(
        f"\n===== TUNING {model_name.upper()} ====="
    )

    X_train = train[FEATURE_COLUMNS]
    y_train = train[TARGET]

    X_validation = validation[FEATURE_COLUMNS]
    y_validation = validation[TARGET]

    # Prevent excessive nested parallelism

    if "n_jobs" in estimator.get_params():
        estimator.set_params(n_jobs=1)

    pipeline = build_pipeline(
        estimator,
        target_transform="log"
    )

    # Parameters inside TransformedTargetRegressor
    # and the preprocessing pipeline

    search_parameters = {
        f"regressor__regressor__{key}": values
        for key, values in parameter_space.items()
    }

    search = RandomizedSearchCV(
        estimator=pipeline,
        param_distributions=search_parameters,
        n_iter=N_ITER,
        scoring=negative_mae,
        cv=folds,
        random_state=RANDOM_STATE,
        n_jobs=2,
        verbose=1,
        refit=True,
        return_train_score=True,
        error_score="raise"
    )

    start_time = time.perf_counter()

    search.fit(
        X_train,
        y_train
    )

    tuning_time = (
        time.perf_counter() - start_time
    )

    best_model = search.best_estimator_

    train_predictions = np.maximum(
        best_model.predict(X_train),
        0
    )

    validation_predictions = np.maximum(
        best_model.predict(X_validation),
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

    best_parameters = {
        key.replace(
            "regressor__regressor__", ""
        ): value

        for key, value
        in search.best_params_.items()
    }

    print("\nBest hyperparameters:")

    for key, value in best_parameters.items():
        print(f"{key}: {value}")

    print(
        "\nBest cross-validation MAE:",
        round(-search.best_score_, 4)
    )

    print("\nTraining metrics:")

    for metric, value in train_metrics.items():
        print(f"{metric}: {value:.4f}")

    print("\nValidation metrics:")

    for metric, value in validation_metrics.items():
        print(f"{metric}: {value:.4f}")

    print(
        f"\nTuning time: {tuning_time:.2f} seconds"
    )

    # Save tuned model separately

    configuration = f"{model_name}_log_tuned"

    model_path = (
        MODEL_DIR / f"{configuration}.joblib"
    )

    joblib.dump(
        best_model,
        model_path
    )

    # Save all cross-validation results

    cv_results = pd.DataFrame(
        search.cv_results_
    )

    cv_results.to_csv(
        RESULT_DIR / f"{configuration}_cv_results.csv",
        index=False
    )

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

    # Save best hyperparameters

    with open(
        RESULT_DIR / f"{configuration}_parameters.json",
        "w"
    ) as file:

        json.dump(
            best_parameters,
            file,
            indent=4
        )

    return {

        "model": model_name,

        "configuration": configuration,

        "cv_MAE": float(
            -search.best_score_
        ),

        "tuning_time_seconds": tuning_time,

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
# 7. Compare tuned and initial models
# ==================================================

def compare_models(tuned_results):

    original = pd.read_csv(
        RESULT_DIR / "model_comparison.csv"
    )

    with open(
        RESULT_DIR / "baseline_results.json"
    ) as file:

        baseline = json.load(file)

    baseline_mae = (
        baseline["validation_metrics"]["MAE"]
    )

    baseline_rmsle = (
        baseline["validation_metrics"]["RMSLE"]
    )

    tuned_results["MAE_improvement_percent"] = (
        100 * (
            baseline_mae
            - tuned_results["validation_MAE"]
        ) / baseline_mae
    )

    tuned_results["RMSLE_improvement_percent"] = (
        100 * (
            baseline_rmsle
            - tuned_results["validation_RMSLE"]
        ) / baseline_rmsle
    )

    tuned_results["beats_baseline_MAE"] = (
        tuned_results["validation_MAE"]
        < baseline_mae
    )

    tuned_results["beats_baseline_RMSLE"] = (
        tuned_results["validation_RMSLE"]
        < baseline_rmsle
    )

    tuned_results["previous_MAE"] = (
        tuned_results["model"].map(
            original[
                original["target_transform"] == "log"
            ].set_index("model")["validation_MAE"]
        )
    )

    tuned_results["tuning_MAE_improvement_percent"] = (
        100 * (
            tuned_results["previous_MAE"]
            - tuned_results["validation_MAE"]
        ) / tuned_results["previous_MAE"]
    )

    tuned_results.to_csv(
        RESULT_DIR / "tuned_model_comparison.csv",
        index=False
    )

    combined = pd.concat(
        [original, tuned_results],
        ignore_index=True
    )

    combined = combined.sort_values(
        ["validation_MAE", "validation_RMSLE"]
    )

    combined.to_csv(
        RESULT_DIR / "combined_model_comparison.csv",
        index=False
    )

    return tuned_results, combined


# ==================================================
# 8. Main tuning pipeline
# ==================================================

def main():

    print("\n===== HYPERPARAMETER TUNING =====")

    train, validation = load_datasets()

    folds = create_cv_folds(train)

    models = create_models()

    parameter_spaces = get_parameter_spaces()

    results = []

    for model_name in [
        "random_forest",
        "gradient_boosting",
        "xgboost"
    ]:

        result = tune_model(
            model_name,
            models[model_name],
            parameter_spaces[model_name],
            train,
            validation,
            folds
        )

        results.append(result)

    tuned_results = pd.DataFrame(results)

    tuned_results, combined = compare_models(
        tuned_results
    )

    print("\n===== TUNING IMPROVEMENT =====")

    print(
        tuned_results[
            [
                "configuration",
                "previous_MAE",
                "validation_MAE",
                "tuning_MAE_improvement_percent"
            ]
        ].round(4).to_string(index=False)
    )

    print("\n===== COMBINED MODEL COMPARISON =====")

    print(
        combined[
            [
                "configuration",
                "validation_MAE",
                "validation_RMSE",
                "validation_RMSLE",
                "validation_R2",
                "MAE_improvement_percent"
            ]
        ].round(4).to_string(index=False)
    )

    best = combined.iloc[0]

    print("\n===== CURRENT BEST BY VALIDATION MAE =====")

    print("Model:", best["configuration"])
    print("MAE:", best["validation_MAE"])
    print("RMSE:", best["validation_RMSE"])
    print("RMSLE:", best["validation_RMSLE"])
    print("R2:", best["validation_R2"])

    print("\n===== FINAL SUMMARY =====")

    print("Algorithms tuned:", len(results))
    print("Configurations per algorithm:", N_ITER)
    print("CV folds:", len(folds))

    print(
        "Total CV fits:",
        len(results) * N_ITER * len(folds)
    )

    print("Original models preserved: Yes")
    print("Test dataset evaluated: No")
    print("Final model selected: No")
    print("Existing severity model modified: No")

    print("\nHYPERPARAMETER TUNING COMPLETED")


if __name__ == "__main__":
    main()