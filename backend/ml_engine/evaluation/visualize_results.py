from pathlib import Path
import json
import joblib
import numpy as np
import pandas as pd

import matplotlib

matplotlib.use("Agg")

import matplotlib.pyplot as plt
import seaborn as sns

# ==================================================
# 1. Configuration
# ==================================================

BASE_DIR = Path(__file__).resolve().parents[1]

DATASET_DIR = BASE_DIR / "datasets" / "training"
RESULT_DIR = BASE_DIR / "evaluation" / "results"
MODEL_DIR = BASE_DIR / "models"
FIGURE_DIR = BASE_DIR / "evaluation" / "figures"

FIGURE_DIR.mkdir(parents=True, exist_ok=True)

sns.set_theme(style="whitegrid")

plt.rcParams.update({
    "figure.figsize": (11, 6),
    "font.size": 11,
    "axes.titlesize": 15,
    "axes.labelsize": 12,
    "figure.dpi": 120
})

BLUE = "#2563EB"
GREEN = "#059669"
ORANGE = "#F59E0B"
RED = "#DC2626"
GREY = "#64748B"


# ==================================================
# 2. Save figure
# ==================================================

def save_figure(filename):

    path = FIGURE_DIR / filename

    plt.tight_layout()

    plt.savefig(
        path,
        dpi=300,
        bbox_inches="tight",
        facecolor="white"
    )

    plt.close()

    print("Saved:", filename)


# ==================================================
# 3. Dataset distribution
# ==================================================

def plot_dataset_distribution():

    datasets = {
        "Training\n2000-2019": pd.read_csv(
            DATASET_DIR / "train.csv"
        ),

        "Validation\n2020-2022": pd.read_csv(
            DATASET_DIR / "validation.csv"
        ),

        "Testing\n2023-2025": pd.read_csv(
            DATASET_DIR / "test.csv"
        )
    }

    counts = [
        len(df)
        for df in datasets.values()
    ]

    total = sum(counts)

    plt.figure(figsize=(9, 6))

    bars = plt.bar(
        list(datasets.keys()),
        counts,
        color=[BLUE, ORANGE, GREEN]
    )

    for bar, count in zip(bars, counts):

        plt.text(
            bar.get_x() + bar.get_width() / 2,
            count + 20,
            f"{count:,}\n({count / total:.1%})",
            ha="center"
        )

    plt.ylim(0, max(counts) * 1.2)

    plt.title(
        "Chronological Dataset Distribution"
    )

    plt.ylabel("Number of records")

    save_figure(
        "01_dataset_distribution.png"
    )


# ==================================================
# 4. Algorithm comparison
# ==================================================

def plot_algorithm_comparison():

    df = pd.read_csv(
        RESULT_DIR / "combined_model_comparison.csv"
    )

    with open(
        RESULT_DIR / "baseline_results.json"
    ) as file:

        baseline = json.load(file)

    baseline_mae = (
        baseline["validation_metrics"]["MAE"]
    )

    df = df.sort_values(
        "validation_MAE",
        ascending=False
    )

    colors = [
        GREEN if name == "random_forest_log"
        else BLUE
        for name in df["configuration"]
    ]

    plt.figure(figsize=(12, 8))

    bars = plt.barh(
        df["configuration"],
        df["validation_MAE"],
        color=colors
    )

    plt.axvline(
        baseline_mae,
        color=RED,
        linestyle="--",
        label="Median baseline"
    )

    for bar, value in zip(
        bars,
        df["validation_MAE"]
    ):

        plt.text(
            value + 8,
            bar.get_y() + bar.get_height() / 2,
            f"{value:.2f}",
            va="center"
        )

    plt.xlim(
        0,
        df["validation_MAE"].max() * 1.15
    )

    plt.title(
        "ML Algorithm Comparison - Validation MAE"
    )

    plt.xlabel(
        "Mean Absolute Error (Lower is better)"
    )

    plt.legend()

    save_figure(
        "02_algorithm_comparison.png"
    )


# ==================================================
# 5. Hyperparameter tuning comparison
# ==================================================

def plot_tuning_comparison():

    df = pd.read_csv(
        RESULT_DIR / "tuned_model_comparison.csv"
    )

    names = (
        df["model"]
        .str.replace("_", " ")
        .str.title()
    )

    x = np.arange(len(df))

    width = 0.35

    plt.figure(figsize=(10, 6))

    before = plt.bar(
        x - width / 2,
        df["previous_MAE"],
        width,
        label="Before tuning",
        color=BLUE
    )

    after = plt.bar(
        x + width / 2,
        df["validation_MAE"],
        width,
        label="After tuning",
        color=ORANGE
    )

    plt.bar_label(
        before,
        fmt="%.2f",
        padding=4
    )

    plt.bar_label(
        after,
        fmt="%.2f",
        padding=4
    )

    plt.xticks(x, names)

    plt.ylim(
        0,
        max(
            df["previous_MAE"].max(),
            df["validation_MAE"].max()
        ) * 1.2
    )

    plt.ylabel("Validation MAE")

    plt.title(
        "Impact of Hyperparameter Tuning"
    )

    plt.legend()

    save_figure(
        "03_hyperparameter_tuning.png"
    )


# ==================================================
# 6. Baseline vs selected model
# ==================================================

def plot_baseline_comparison():

    with open(
        RESULT_DIR / "final_test_results.json"
    ) as file:

        results = json.load(file)

    model = results["model_test_metrics"]

    baseline = results["baseline_test_metrics"]

    metrics = ["MAE", "RMSE", "RMSLE", "R2"]

    fig, axes = plt.subplots(
        2, 2,
        figsize=(12, 9)
    )

    for ax, metric in zip(
        axes.flat,
        metrics
    ):

        values = [
            baseline[metric],
            model[metric]
        ]

        bars = ax.bar(
            ["Median Baseline", "Random Forest"],
            values,
            color=[GREY, GREEN]
        )

        ax.bar_label(
            bars,
            fmt="%.4f",
            padding=4
        )

        ax.axhline(
            0,
            color="black",
            linewidth=0.7
        )

        ax.margins(y=0.2)

        ax.set_title(metric)

        if metric == "R2":
            ax.set_ylabel("Higher is better")
        else:
            ax.set_ylabel("Lower is better")

    fig.suptitle(
        "Independent Test Performance (2023-2025)",
        fontsize=17
    )

    save_figure(
        "04_baseline_vs_selected_model.png"
    )


# ==================================================
# 7. Actual vs predicted injuries
# ==================================================

def plot_actual_vs_predicted():

    df = pd.read_csv(
        RESULT_DIR / "final_test_predictions.csv"
    )

    plt.figure(figsize=(10, 8))

    for disaster, group in df.groupby(
        "disaster_type"
    ):

        plt.scatter(
            group["actual_injuries"] + 1,
            group["predicted_injuries"] + 1,
            label=disaster,
            alpha=0.7,
            s=45
        )

    maximum = max(
        df["actual_injuries"].max(),
        df["predicted_injuries"].max()
    ) + 1

    plt.plot(
        [1, maximum],
        [1, maximum],
        linestyle="--",
        color=RED,
        label="Perfect prediction"
    )

    worst = df.loc[
        df["absolute_error"].idxmax()
    ]

    plt.annotate(
        "Largest prediction error",
        xy=(
            worst["actual_injuries"] + 1,
            worst["predicted_injuries"] + 1
        ),
        xytext=(-150, -35),
        textcoords="offset points",
        arrowprops={
            "arrowstyle": "->",
            "color": RED
        }
    )

    plt.xscale("log")
    plt.yscale("log")

    plt.xlim(1, maximum * 1.5)
    plt.ylim(1, maximum * 1.5)

    plt.xlabel("Reported injuries + 1 (log scale)")

    plt.ylabel("Predicted injuries + 1 (log scale)")

    plt.title(
        "Actual vs Predicted Injury Counts"
    )

    plt.legend()

    save_figure(
        "05_actual_vs_predicted.png"
    )


# ==================================================
# 8. Residual distribution
# ==================================================

def plot_residual_distribution():

    df = pd.read_csv(
        RESULT_DIR / "final_test_predictions.csv"
    )

    residuals = (
        df["predicted_injuries"]
        - df["actual_injuries"]
    )

    log_residuals = (
        np.log1p(df["predicted_injuries"])
        - np.log1p(df["actual_injuries"])
    )

    fig, axes = plt.subplots(
        1, 2,
        figsize=(14, 6)
    )

    axes[0].scatter(
        df["actual_injuries"] + 1,
        residuals,
        alpha=0.65,
        color=BLUE
    )

    axes[0].axhline(
        0,
        color=RED,
        linestyle="--"
    )

    axes[0].set_xscale("log")

    axes[0].set_yscale(
        "symlog",
        linthresh=10
    )

    axes[0].set_xlabel(
        "Reported injuries + 1"
    )

    axes[0].set_ylabel(
        "Predicted - reported injuries"
    )

    axes[0].set_title(
        "Residuals vs Reported Injuries"
    )

    axes[1].hist(
        log_residuals,
        bins=35,
        color=BLUE,
        edgecolor="white"
    )

    axes[1].axvline(
        0,
        color=RED,
        linestyle="--"
    )

    axes[1].set_xlabel(
        "Log-transformed residual"
    )

    axes[1].set_ylabel(
        "Number of records"
    )

    axes[1].set_title(
        "Log Residual Distribution"
    )

    fig.suptitle(
        "Independent Test Error Analysis",
        fontsize=16
    )

    save_figure(
        "06_residual_distribution.png"
    )


# ==================================================
# 9. Disaster-wise performance
# ==================================================

def plot_disaster_performance():

    df = pd.read_csv(
        RESULT_DIR / "final_test_disaster_wise.csv"
    )

    fig, axes = plt.subplots(
        1, 2,
        figsize=(14, 6)
    )

    x = np.arange(len(df))

    width = 0.35

    axes[0].bar(
        x - width / 2,
        df["baseline_MAE"],
        width,
        color=GREY,
        label="Baseline"
    )

    axes[0].bar(
        x + width / 2,
        df["MAE"],
        width,
        color=BLUE,
        label="Random Forest"
    )

    axes[0].set_yscale("log")

    labels = [
        f"{name}\n(n={count})"
        for name, count in zip(
            df["disaster_type"],
            df["records"]
        )
    ]

    axes[0].set_xticks(x, labels)

    axes[0].set_ylabel("MAE (log scale)")

    axes[0].set_title(
        "Disaster-wise Test MAE"
    )

    axes[0].legend()

    colors = [
        GREEN if value >= 0 else RED
        for value in df[
            "MAE_improvement_percent"
        ]
    ]

    bars = axes[1].bar(
        x,
        df["MAE_improvement_percent"],
        color=colors
    )

    axes[1].bar_label(
        bars,
        fmt="%.1f%%",
        padding=4
    )

    axes[1].axhline(
        0,
        color="black",
        linewidth=0.8
    )

    axes[1].set_xticks(x, labels)

    axes[1].margins(y=0.2)

    axes[1].set_ylabel(
        "Improvement over baseline (%)"
    )

    axes[1].set_title(
        "Relative Model Performance"
    )

    save_figure(
        "07_disaster_wise_performance.png"
    )


# ==================================================
# 10. Feature importance
# ==================================================

def plot_feature_importance():

    model = joblib.load(
        MODEL_DIR / "selected_injury_model.joblib"
    )

    pipeline = model.regressor_

    regressor = pipeline.named_steps[
        "regressor"
    ]

    preprocessing = pipeline[:-1]

    feature_names = (
        preprocessing.get_feature_names_out()
    )

    importance = regressor.feature_importances_

    assert len(feature_names) == len(importance)

    groups = {}

    for name, value in zip(
        feature_names,
        importance
    ):

        name = name.split("__")[-1]

        if name.startswith("country_"):
            group = "Country"

        elif name.startswith("disaster_type_"):
            group = "Disaster type"

        elif name in [
            "affected_population",
            "affected_population_log"
        ]:
            group = "Affected population"

        elif name in [
            "month_sin",
            "month_cos"
        ]:
            group = "Seasonality"

        else:
            group = name

        groups[group] = (
            groups.get(group, 0)
            + float(value)
        )

    df = pd.DataFrame({
        "feature_group": list(groups.keys()),
        "importance": list(groups.values())
    })

    df["importance_percent"] = (
        df["importance"] * 100
    )

    df = df.sort_values(
        "importance_percent"
    )

    df.to_csv(
        RESULT_DIR / "feature_importance.csv",
        index=False
    )

    plt.figure(figsize=(10, 6))

    bars = plt.barh(
        df["feature_group"],
        df["importance_percent"],
        color=BLUE
    )

    plt.bar_label(
        bars,
        fmt="%.2f%%",
        padding=5
    )

    plt.xlim(
        0,
        df["importance_percent"].max() * 1.2
    )

    plt.xlabel(
        "Grouped impurity-based importance (%)"
    )

    plt.title(
        "Random Forest Feature Importance"
    )

    plt.figtext(
        0.5,
        0.01,
        "Model-specific importance; "
        "does not establish causation.",
        ha="center",
        fontsize=9
    )

    save_figure(
        "08_feature_importance.png"
    )


# ==================================================
# 11. Main visualization pipeline
# ==================================================

def main():

    print("\n===== ML PERFORMANCE VISUALIZATION =====")

    plot_dataset_distribution()

    plot_algorithm_comparison()

    plot_tuning_comparison()

    plot_baseline_comparison()

    plot_actual_vs_predicted()

    plot_residual_distribution()

    plot_disaster_performance()

    plot_feature_importance()

    expected_files = [
        "01_dataset_distribution.png",
        "02_algorithm_comparison.png",
        "03_hyperparameter_tuning.png",
        "04_baseline_vs_selected_model.png",
        "05_actual_vs_predicted.png",
        "06_residual_distribution.png",
        "07_disaster_wise_performance.png",
        "08_feature_importance.png"
    ]

    for filename in expected_files:

        path = FIGURE_DIR / filename

        assert path.is_file()
        assert path.stat().st_size > 0

    print("\n===== FINAL SUMMARY =====")

    print("Graphs generated:", len(expected_files))
    print("Image resolution: 300 DPI")
    print("Image format: PNG")
    print("Output directory:", FIGURE_DIR)

    print("Extreme records retained: Yes")
    print("Model retrained: No")
    print("Test metrics modified: No")
    print("Existing severity model modified: No")

    print("\nVISUALIZATION COMPLETED")


if __name__ == "__main__":
    main()