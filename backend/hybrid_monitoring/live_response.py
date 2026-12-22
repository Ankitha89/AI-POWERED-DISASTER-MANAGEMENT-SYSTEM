
from hybrid_monitoring.flood_monitoring.combined_monitor import (
    monitor_flood
)

from hybrid_monitoring.integrated_response import (
    process_multiple_disasters
)


def process_live_response(
    locations,
    ground_reports,
    inventory,
    days=1,
    minimum_coverage=0.5
):

    disaster_reports = []

    for location in locations:

        # Fetch live monitoring data
        automatic_data = monitor_flood(
            latitude=location["latitude"],
            longitude=location["longitude"],
            location=location["location"]
        )

        # Find the corresponding ground report
        manual_report = ground_reports.get(
            location["location"]
        )

        disaster_reports.append({
            "automatic_data": automatic_data,
            "manual_report": manual_report
        })

    # Execute integrated response
    result = process_multiple_disasters(
        disaster_reports=disaster_reports,
        inventory=inventory,
        days=days,
        minimum_coverage=minimum_coverage
    )

    return {
        "monitoring_mode": "Live",
        "monitored_locations": len(locations),
        "monitoring_data": [
            report["automatic_data"]
            for report in disaster_reports
        ],
        "response": result
    }
