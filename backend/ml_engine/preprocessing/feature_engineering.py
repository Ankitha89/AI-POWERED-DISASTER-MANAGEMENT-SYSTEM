from pathlib import Path
import pandas as pd
import numpy as np

# ==================================================
# 1. File paths and configuration
# ==================================================

BASE_DIR = Path(__file__).resolve().parents[1]

INPUT_FILE = (
    BASE_DIR / "datasets" / "harmonized"
    / "historical_disaster_catalog.csv"
)

OUTPUT_DIR = BASE_DIR / "datasets" / "training"

OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

SUPPORTED_DISASTERS = [
    "Flood",
    "Earthquake",
    "Cyclone",
    "Fire",
    "Landslide"
]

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
# 2. Load historical dataset
# ==================================================

def load_dataset():

    df = pd.read_csv(
        INPUT_FILE,
        low_memory=False,
        dtype={"source_record_id": "string"}
    )

    print("Total historical records:", len(df))

    df = df[
        df["dataset_source"] == "EM-DAT"
    ].copy()

    print("EM-DAT records:", len(df))

    return df


# ==================================================
# 3. Validate candidate records
# ==================================================

def validate_records(df):

    required_columns = [
        "record_uid",
        "source_record_id",
        "disaster_type",
        "country",
        "year",
        "month",
        "emdat_affected",
        "injured"
    ]

    missing_columns = [
        col for col in required_columns
        if col not in df.columns
    ]

    if missing_columns:
        raise ValueError(
            f"Missing columns: {missing_columns}"
        )

    df = df.dropna(
        subset=required_columns
    ).copy()

    numeric_columns = [
        "year",
        "month",
        "emdat_affected",
        "injured"
    ]

    for col in numeric_columns:

        df[col] = pd.to_numeric(
            df[col],
            errors="coerce"
        )

    valid = (
        df["disaster_type"].isin(
            SUPPORTED_DISASTERS
        )
        & df["year"].between(2000, 2025)
        & df["month"].between(1, 12)
        & df["emdat_affected"].gt(0)
        & df["injured"].gt(0)
    )

    for col in numeric_columns:

        valid &= np.isfinite(df[col])
        valid &= df[col].mod(1).eq(0)

    df = df.loc[valid].copy()

    if not df["record_uid"].is_unique:
        raise ValueError("Duplicate internal record IDs")

    print("Validated candidate records:", len(df))

    return df


# ==================================================
# 4. Generate engineered features
# ==================================================

def engineer_features(df):

    result = pd.DataFrame(index=df.index)

    # Metadata for auditing

    result["record_uid"] = df["record_uid"]

    result["source_record_id"] = (
        df["source_record_id"]
    )

    # Remove country suffix from EM-DAT identifiers
    # Example: 2020-0123-IND -> 2020-0123

    result["event_group_id"] = (
        df["source_record_id"]
        .str.replace(
            r"-[A-Z]{3}$",
            "",
            regex=True
        )
    )

    result["year"] = df["year"].astype(int)
    result["month"] = df["month"].astype(int)

    # Categorical features

    result["disaster_type"] = df["disaster_type"]
    result["country"] = df["country"]

    # Affected population features

    result["affected_population"] = (
        df["emdat_affected"].astype(int)
    )

    result["affected_population_log"] = np.log1p(
        result["affected_population"]
    )

    # Cyclical month encoding

    result["month_sin"] = np.sin(
        2 * np.pi * (result["month"] - 1) / 12
    )

    result["month_cos"] = np.cos(
        2 * np.pi * (result["month"] - 1) / 12
    )

    # Regression target

    result["injured"] = df["injured"].astype(int)

    return result.reset_index(drop=True)


# ==================================================
# 5. Chronological dataset splitting
# ==================================================

def split_dataset(df):

    train = df[
        df["year"] <= 2019
    ].copy()

    validation = df[
        df["year"].between(2020, 2022)
    ].copy()

    test = df[
        df["year"].between(2023, 2025)
    ].copy()

    # Check for event overlap between splits

    train_events = set(train["event_group_id"])
    validation_events = set(validation["event_group_id"])
    test_events = set(test["event_group_id"])

    overlap = (
        (train_events & validation_events)
        | (train_events & test_events)
        | (validation_events & test_events)
    )

    if overlap:

        print(
            "Cross-split event groups excluded:",
            len(overlap)
        )

        train = train[
            ~train["event_group_id"].isin(overlap)
        ].copy()

        validation = validation[
            ~validation["event_group_id"].isin(overlap)
        ].copy()

        test = test[
            ~test["event_group_id"].isin(overlap)
        ].copy()

    return train, validation, test


# ==================================================
# 6. Validate final datasets
# ==================================================

def validate_splits(train, validation, test):

    datasets = {
        "Training": train,
        "Validation": validation,
        "Testing": test
    }

    for name, df in datasets.items():

        if df.empty:
            raise ValueError(
                f"{name} dataset is empty"
            )

        if df[FEATURE_COLUMNS + [TARGET]].isna().any().any():
            raise ValueError(
                f"Missing values in {name}"
            )

        if not df["record_uid"].is_unique:
            raise ValueError(
                f"Duplicate records in {name}"
            )

        if not df[TARGET].gt(0).all():
            raise ValueError(
                f"Invalid target values in {name}"
            )

        print(f"{name}: validation passed")

    assert train["year"].max() < validation["year"].min()

    assert validation["year"].max() < test["year"].min()

    assert set(train["event_group_id"]).isdisjoint(
        validation["event_group_id"]
    )

    assert set(train["event_group_id"]).isdisjoint(
        test["event_group_id"]
    )

    assert set(validation["event_group_id"]).isdisjoint(
        test["event_group_id"]
    )

    print("Chronological validation passed")
    print("Event overlap validation passed")


# ==================================================
# 7. Display dataset statistics
# ==================================================

def display_summary(name, df):

    print(f"\n===== {name.upper()} DATASET =====")

    print("Records:", len(df))

    print(
        "Year range:",
        df["year"].min(),
        "-",
        df["year"].max()
    )

    print(
        "Unique event groups:",
        df["event_group_id"].nunique()
    )

    print(
        "Countries:",
        df["country"].nunique()
    )

    print(
        "Median injuries:",
        df[TARGET].median()
    )

    print(
        "Maximum injuries:",
        df[TARGET].max()
    )

    print("\nDisaster distribution:")

    print(
        df["disaster_type"].value_counts()
    )


# ==================================================
# 8. Main pipeline
# ==================================================

def main():

    print("\n===== FEATURE ENGINEERING =====")

    df = load_dataset()

    df = validate_records(df)

    df = engineer_features(df)

    train, validation, test = split_dataset(df)

    print("\n===== DATASET VALIDATION =====")

    validate_splits(
        train,
        validation,
        test
    )

    final_dataset = pd.concat(
        [train, validation, test],
        ignore_index=True
    )

    final_dataset.to_csv(
        OUTPUT_DIR / "injury_impact_dataset.csv",
        index=False
    )

    train.to_csv(
        OUTPUT_DIR / "train.csv",
        index=False
    )

    validation.to_csv(
        OUTPUT_DIR / "validation.csv",
        index=False
    )

    test.to_csv(
        OUTPUT_DIR / "test.csv",
        index=False
    )

    display_summary("Training", train)
    display_summary("Validation", validation)
    display_summary("Testing", test)

    print("\n===== FINAL SUMMARY =====")

    print("Total usable records:", len(final_dataset))
    print("Training records:", len(train))
    print("Validation records:", len(validation))
    print("Testing records:", len(test))

    print("\nCandidate features:")

    for feature in FEATURE_COLUMNS:
        print("-", feature)

    print("\nTarget variable:", TARGET)

    print("\nOutput directory:", OUTPUT_DIR)

    print("Existing severity model modified: No")
    print("Artificial labels generated: No")
    print("Models trained: No")

    print("\nFEATURE ENGINEERING COMPLETED")


if __name__ == "__main__":
    main()