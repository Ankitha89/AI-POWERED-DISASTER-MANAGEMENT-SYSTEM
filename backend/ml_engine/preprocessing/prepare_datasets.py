from pathlib import Path
import pandas as pd
import numpy as np

# ==================================================
# 1. Dataset paths
# ==================================================

BASE_DIR = Path(__file__).resolve().parents[1]

PROCESSED_DIR = BASE_DIR / "datasets" / "processed"
OUTPUT_DIR = BASE_DIR / "datasets" / "harmonized"

OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

SUPPORTED_DISASTERS = [
    "Flood",
    "Fire",
    "Earthquake",
    "Cyclone",
    "Landslide"
]


# ==================================================
# 2. Common helper functions
# ==================================================

def get_column(df, column):
    if column in df.columns:
        return df[column].copy()

    return pd.Series(pd.NA, index=df.index)


def numeric_column(df, column):
    values = pd.to_numeric(
        get_column(df, column),
        errors="coerce"
    )

    values = values.replace(
        [np.inf, -np.inf],
        np.nan
    )

    # Negative impact counts are invalid
    return values.mask(values < 0)


def text_column(df, column):
    values = get_column(df, column).astype("string")
    return values.str.strip().replace("", pd.NA)


def parse_dates(values):
    return pd.to_datetime(
        values,
        format="%Y/%m/%d",
        errors="coerce"
    )


# ==================================================
# 3. Prepare EM-DAT dataset
# ==================================================

def prepare_emdat():

    df = pd.read_csv(
        PROCESSED_DIR / "emdat_selected.csv",
        low_memory=False
    )

    result = pd.DataFrame(index=df.index)

    df.columns = [
        str(c).strip().strip('"').strip()
        for c in df.columns
    ]

    if not df.columns.is_unique:
        raise ValueError("Duplicate normalized columns")

    result["dataset_source"] = "EM-DAT"
    result["source_record_id"] = text_column(df, "DisNo.")
    result["reporting_level"] = "Country-event"

    result["country"] = text_column(df, "Country")
    result["region"] = pd.NA
    result["district"] = pd.NA
    result["local_area"] = pd.NA

    result["disaster_type"] = text_column(
        df, "project_disaster_type"
    )

    result["original_event_type"] = text_column(
        df, "Disaster Subtype"
    )

    result["year"] = numeric_column(df, "Start Year")
    result["month"] = numeric_column(df, "Start Month")
    result["day"] = numeric_column(df, "Start Day")

    result["event_date"] = pd.to_datetime(
        {
            "year": result["year"],
            "month": result["month"],
            "day": result["day"]
        },
        errors="coerce"
    )

    result["deaths"] = numeric_column(
        df, "Total Deaths"
    )

    result["injured"] = numeric_column(
        df, "No. Injured"
    )

    result["emdat_affected"] = numeric_column(
        df, "No. Affected"
    )

    result["emdat_total_affected"] = numeric_column(
        df, "Total Affected"
    )

    result["directly_affected"] = np.nan
    result["indirectly_affected"] = np.nan

    result["homeless"] = numeric_column(
        df, "No. Homeless"
    )

    result["houses_destroyed"] = np.nan
    result["houses_damaged"] = np.nan
    result["road_damage_metres"] = np.nan
    result["education_centres_reported"] = np.nan
    result["hospitals_reported"] = np.nan
    result["evacuated"] = np.nan
    result["relocated"] = np.nan

    result["magnitude"] = numeric_column(
        df, "Magnitude"
    )

    result["magnitude_unit"] = text_column(
        df, "Magnitude Scale"
    )

    result["economic_damage_usd"] = (
        numeric_column(df, "Total Damage ('000 US$)")
        * 1000
    )

    result["adjusted_damage_usd"] = (
        numeric_column(
            df,
            "Total Damage, Adjusted ('000 US$)"
        ) * 1000
    )

    result["zero_semantics"] = "Source verification required"

    return result


# ==================================================
# 4. Prepare DesInventar datasets
# ==================================================

def prepare_desinventar(
    filename,
    source,
    country,
    region_column,
    district_column,
    local_column
):

    df = pd.read_csv(
        PROCESSED_DIR / filename,
        low_memory=False,
        dtype={"Serial": "string"}
    )

    result = pd.DataFrame(index=df.index)

    result["dataset_source"] = source
    result["source_record_id"] = text_column(df, "Serial")

    result["country"] = country

    result["region"] = text_column(
        df, region_column
    )

    result["district"] = text_column(
        df, district_column
    )

    result["local_area"] = text_column(
        df, local_column
    )

    # Administrative detail does not guarantee
    # that a record represents a single village.
    result["reporting_level"] = "Subnational-report"

    result["disaster_type"] = text_column(
        df, "project_disaster_type"
    )

    result["original_event_type"] = text_column(
        df, "Event"
    )

    result["event_date"] = parse_dates(
        get_column(df, "Date (YMD)")
    )

    raw_dates = text_column(df, "Date (YMD)")

    parts = raw_dates.str.extract(
        r"^(\d{4})/(\d{1,2})/(\d{1,2})$"
    )

    year = pd.to_numeric(parts[0], errors="coerce")
    month = pd.to_numeric(parts[1], errors="coerce")
    day = pd.to_numeric(parts[2], errors="coerce")

    result["year"] = year.where(
        year.between(1900, 2100)
    )

    result["month"] = month.where(
        month.between(1, 12)
    )

    result["day"] = result["event_date"].dt.day

    result["original_date"] = raw_dates

    result["date_precision"] = "unknown"

    result.loc[
        result["year"].notna(),
        "date_precision"
    ] = "year"

    result.loc[
        result["year"].notna()
        & result["month"].notna(),
        "date_precision"
    ] = "month"

    result.loc[
        result["event_date"].notna(),
        "date_precision"
    ] = "day"

    result["invalid_calendar_date"] = (
        result["event_date"].isna()
        & result["year"].notna()
        & result["month"].notna()
        & day.gt(0)
    ).fillna(False)

    result["deaths"] = numeric_column(df, "Deaths")
    result["injured"] = numeric_column(df, "Injured")

    result["emdat_affected"] = np.nan
    result["emdat_total_affected"] = np.nan

    result["directly_affected"] = numeric_column(
        df, "Directly affected"
    )

    result["indirectly_affected"] = numeric_column(
        df, "Indirectly Affected"
    )

    result["homeless"] = np.nan

    result["houses_destroyed"] = numeric_column(
        df, "Houses Destroyed"
    )

    result["houses_damaged"] = numeric_column(
        df, "Houses Damaged"
    )

    result["road_damage_metres"] = numeric_column(
        df, "Damages in roads Mts"
    )

    result["education_centres_reported"] = numeric_column(
        df, "Education centers"
    )

    result["hospitals_reported"] = numeric_column(
        df, "Hospitals"
    )

    result["evacuated"] = numeric_column(
        df, "Evacuated"
    )

    result["relocated"] = numeric_column(
        df, "Relocated"
    )

    result["magnitude"] = numeric_column(
        df, "Magnitude"
    )

    # Magnitude units are not established
    result["magnitude_unit"] = pd.NA

    result["economic_damage_usd"] = numeric_column(
        df, "Losses $USD"
    )

    result["adjusted_damage_usd"] = np.nan

    result["zero_semantics"] = (
        "Ambiguous export zeros"
        if country == "Indonesia"
        else "Source verification required"
    )

    return result


# ==================================================
# 5. Generate data quality summary
# ==================================================

def generate_quality_report(df):

    columns = [
        "deaths",
        "injured",
        "emdat_affected",
        "emdat_total_affected",
        "directly_affected",
        "indirectly_affected",
        "houses_destroyed",
        "houses_damaged",
        "road_damage_metres",
        "magnitude",
        "economic_damage_usd"
    ]

    records = []

    for source, group in df.groupby("dataset_source"):

        for column in columns:

            values = group[column]

            records.append({
                "dataset_source": source,
                "attribute": column,
                "total_records": len(group),
                "available": int(values.notna().sum()),
                "missing": int(values.isna().sum()),
                "zero_values": int((values == 0).sum()),
                "positive_values": int((values > 0).sum()),
                "missing_percentage": round(
                    values.isna().mean() * 100, 2
                )
            })

    return pd.DataFrame(records)


# ==================================================
# 6. Main preparation pipeline
# ==================================================

def main():

    print("\n===== DATASET HARMONIZATION =====")

    datasets = {
        "emdat": prepare_emdat(),

        "odisha": prepare_desinventar(
            "desinventar_odisha_selected.csv",
            "DesInventar Odisha",
            "India",
            "State",
            "District",
            "Block"
        ),

        "nepal": prepare_desinventar(
            "desinventar_nepal_selected.csv",
            "DesInventar Nepal",
            "Nepal",
            "region",
            "district",
            "village"
        ),

        "indonesia": prepare_desinventar(
            "desinventar_indonesia_selected.csv",
            "DesInventar Indonesia",
            "Indonesia",
            "Province",
            "District",
            "Sub-District"
        )
    }

    for name, df in datasets.items():

        print(f"{name}: {len(df)} records")

        if not df["disaster_type"].isin(
            SUPPORTED_DISASTERS
        ).all():
            raise ValueError(
                f"Unsupported disaster type in {name}"
            )

        # Unique ingestion identifier, not event identifier
        df["record_uid"] = [
            f"{name}-{i + 1:06d}"
            for i in range(len(df))
        ]

        df["duplicate_source_id"] = (
            df["source_record_id"].duplicated(keep=False)
        )

        df.to_csv(
            OUTPUT_DIR / f"{name}_harmonized.csv",
            index=False
        )

    # Combined catalog for auditing only
    catalog = pd.concat(
        datasets.values(),
        ignore_index=True
    )

    assert catalog["record_uid"].is_unique

    catalog.to_csv(
        OUTPUT_DIR / "historical_disaster_catalog.csv",
        index=False
    )

    quality = generate_quality_report(catalog)

    quality.to_csv(
        OUTPUT_DIR / "data_quality_report.csv",
        index=False
    )

    print("\n===== TOTAL RECORDS =====")
    print(len(catalog))

    print("\n===== DISASTER DISTRIBUTION =====")
    print(catalog["disaster_type"].value_counts())

    print("\n===== REPORTING LEVELS =====")
    print(catalog["reporting_level"].value_counts())

    print("\n===== RECORDS WITH INCOMPLETE DATES =====")
    print(
        catalog.groupby("dataset_source")["event_date"]
        .apply(lambda x: x.isna().sum())
    )

    print("\n===== REPEATED SOURCE IDENTIFIERS =====")
    print(
        catalog.groupby("dataset_source")[
            "duplicate_source_id"
        ].sum()
    )

    print("\n===== DATA QUALITY REPORT =====")
    print(quality.to_string(index=False))

    print("\n===== HARMONIZATION COMPLETED =====")
    print("Output directory:", OUTPUT_DIR)
    print("Training labels generated: No")
    print("Existing severity model modified: No")


if __name__ == "__main__":
    main()