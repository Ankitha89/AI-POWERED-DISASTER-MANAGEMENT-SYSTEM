
from datetime import datetime, timezone

from hybrid_monitoring.flood_monitoring.flood_data import get_rainfall_data
from hybrid_monitoring.flood_monitoring.flood_risk import assess_rainfall_risk
from hybrid_monitoring.flood_monitoring.river_data import get_river_data


def monitor_flood(latitude, longitude, location):

    # Create structured monitoring report
    report = {
        "location": location,
        "latitude": latitude,
        "longitude": longitude,
        "monitoring_time": datetime.now(timezone.utc).isoformat(),
        "rainfall_24h": None,
        "rainfall_risk": None,
        "river_discharge": [],
        "data_source": "Open-Meteo",
        "errors": []
    }

    # 1. Fetch rainfall data
    weather = get_rainfall_data(latitude, longitude)

    if "error" in weather:
        report["errors"].append(weather["error"])

    else:
        hourly = weather["hourly_rainfall"]

        if len(hourly) == 24 and all(v is not None for v in hourly):

            rainfall_24h = sum(hourly)
            risk = assess_rainfall_risk(rainfall_24h)

            report["rainfall_24h"] = round(rainfall_24h, 2)
            report["rainfall_risk"] = risk["rainfall_risk"]

        else:
            report["errors"].append("Incomplete rainfall data")

    # 2. Fetch river discharge data
    river = get_river_data(latitude, longitude)

    if "error" in river:
        report["errors"].append(river["error"])

    else:
        for date, discharge in zip(
            river["dates"],
            river["river_discharge"]
        ):
            report["river_discharge"].append({
                "date": date,
                "discharge_m3s": discharge
            })

    # 3. Display monitoring report
    print("\nFLOOD MONITORING REPORT")
    print("Location:", report["location"])
    print("Monitoring Time:", report["monitoring_time"])
    print("24-hour Rainfall Forecast:", report["rainfall_24h"], "mm")
    print("Rainfall Risk:", report["rainfall_risk"])

    print("\nRIVER DISCHARGE:")

    for item in report["river_discharge"]:
        print(item["date"], ":", item["discharge_m3s"], "m³/s")

    if report["errors"]:
        print("\nERRORS:", report["errors"])

    print("\nMonitoring cycle completed.")

    # Return structured data
    return report


if __name__ == "__main__":

    result = monitor_flood(
        latitude=27.48,
        longitude=94.58,
        location="Dhemaji, Assam"
    )

    print("\nSTRUCTURED MONITORING DATA:")
    print(result)
