
def combine_monitoring_data(automatic_data, manual_report=None):

    # Create a combined disaster record
    combined_data = {
        "disaster_type": "Flood",
        "location": automatic_data["location"],
        "monitoring_time": automatic_data["monitoring_time"],
        "rainfall_24h": automatic_data["rainfall_24h"],
        "rainfall_risk": automatic_data["rainfall_risk"],
        "river_discharge": automatic_data["river_discharge"],
        "population_affected": None,
        "injured_people": None,
        "infrastructure_damage": None,
        "hazard_intensity": None,
        "monitoring_errors": automatic_data.get("errors", []),
        "report_status": "Awaiting Ground Report",
        "monitoring_type": "Automatic"
    }

    # Check whether a manual report is available
    if manual_report is not None:

        if "error" in manual_report:
            return {"error": "Invalid manual report"}

        # Check whether locations match
        if (
            automatic_data["location"].strip().lower()
            != manual_report["location"].strip().lower()
        ):
            return {"error": "Location mismatch"}

        if manual_report["disaster_type"].lower() != "flood":
            return {"error": "Disaster type mismatch"}

        # Combine ground-level information
        combined_data["population_affected"] = manual_report["population_affected"]
        combined_data["injured_people"] = manual_report["injured_people"]
        combined_data["infrastructure_damage"] = manual_report["infrastructure_damage"]
        combined_data["hazard_intensity"] = manual_report["hazard_intensity"]

        combined_data["report_status"] = "Ground Report Received"
        combined_data["monitoring_type"] = "Hybrid"

    return combined_data
