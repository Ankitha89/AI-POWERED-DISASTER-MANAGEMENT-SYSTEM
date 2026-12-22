
from hybrid_monitoring.hybrid_engine import (
    combine_monitoring_data
)

from hybrid_monitoring.hybrid_severity import (
    predict_hybrid_severity
)

from resource_allocation.multi_resource_allocation import (
    allocate_multiple_resources
)


def process_multiple_disasters(
    disaster_reports,
    inventory,
    days=1,
    minimum_coverage=0.5
):

    villages = []
    pending_reports = []
    rejected_reports = []

    # Process each affected location
    for disaster in disaster_reports:

        automatic_data = disaster["automatic_data"]

        manual_report = disaster.get("manual_report")

        # Combine automatic and manual monitoring
        combined = combine_monitoring_data(
            automatic_data,
            manual_report
        )

        if "error" in combined:

            rejected_reports.append({
                "location": automatic_data["location"],
                "reason": combined["error"]
            })

            continue

        # Predict disaster severity
        severity_result = predict_hybrid_severity(
            combined
        )

        if "error" in severity_result:

            rejected_reports.append({
                "location": combined["location"],
                "reason": severity_result["error"]
            })

            continue

        # Handle missing ground reports
        if severity_result["severity"] is None:

            pending_reports.append({
                "location": combined["location"],
                "rainfall_risk": combined["rainfall_risk"],
                "status": "Awaiting Ground Report"
            })

            continue

        # Prepare village data for optimization
        village = {
            "location": combined["location"],
            "population_affected": combined[
                "population_affected"
            ],
            "injured_people": combined["injured_people"],
            "infrastructure_damage": combined[
                "infrastructure_damage"
            ],
            "hazard_intensity": combined["hazard_intensity"],
            "severity": severity_result["severity"]
        }

        villages.append(village)

    # Check whether allocation can begin
    if not villages:

        return {
            "status": "Awaiting Valid Ground Reports",
            "pending_reports": pending_reports,
            "rejected_reports": rejected_reports,
            "allocation_result": None
        }

    # Perform integrated resource optimization
    allocation_result = allocate_multiple_resources(
        villages=villages,
        inventory=inventory,
        days=days,
        minimum_coverage=minimum_coverage
    )

    if "error" in allocation_result:

        return {
            "status": "Optimization Failed",
            "error": allocation_result,
            "pending_reports": pending_reports,
            "rejected_reports": rejected_reports
        }

    return {
        "status": "Integrated Optimization Completed",
        "processed_villages": len(villages),
        "village_data": villages,
        "pending_reports": pending_reports,
        "rejected_reports": rejected_reports,
        "allocation_result": allocation_result
    }
