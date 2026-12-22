
from hybrid_monitoring.hybrid_engine import combine_monitoring_data
from hybrid_monitoring.hybrid_severity import predict_hybrid_severity
from resource_calculation.resource_calculator import calculate_resources


def process_disaster_response(
    automatic_data,
    manual_report=None,
    days=1
):

    # Step 1: Combine automatic and manual data
    combined_data = combine_monitoring_data(
        automatic_data,
        manual_report
    )

    if "error" in combined_data:
        return combined_data

    # Step 2: Predict disaster severity
    severity_result = predict_hybrid_severity(combined_data)

    if "error" in severity_result:
        return severity_result

    # Step 3: Check whether ground data is available
    if severity_result["severity"] is None:

        return {
            "location": combined_data["location"],
            "disaster_type": combined_data["disaster_type"],
            "rainfall_risk": combined_data["rainfall_risk"],
            "severity": None,
            "resource_requirements": None,
            "status": "Awaiting Ground Report"
        }

    # Step 4: Calculate resource requirements
    resources = calculate_resources(
        population_affected=combined_data["population_affected"],
        injured_people=combined_data["injured_people"],
        days=days
    )

    if "error" in resources:
        return resources

    # Step 5: Generate integrated response
    return {
        "location": combined_data["location"],
        "disaster_type": combined_data["disaster_type"],
        "monitoring_type": combined_data["monitoring_type"],
        "rainfall_risk": combined_data["rainfall_risk"],
        "severity": severity_result["severity"],
        "resource_requirements": resources,
        "status": "Preliminary Resource Requirements Calculated"
    }
