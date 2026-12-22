from datetime import datetime, timezone

from hybrid_monitoring.supabase_monitoring_adapter import (
    get_monitoring_locations,
    get_monitoring_ground_reports,
    get_monitoring_inventory
)

from hybrid_monitoring.flood_monitoring.combined_monitor import (
    monitor_flood
)

from hybrid_monitoring.hybrid_engine import (
    combine_monitoring_data
)


def run_database_monitoring_cycle(client, disaster_id):

    # 1. Retrieve monitoring locations

    location_data = get_monitoring_locations(
        client,
        disaster_id
    )

    locations = location_data["locations"]

    # 2. Retrieve verified ground reports

    ground_data = get_monitoring_ground_reports(
        client,
        disaster_id
    )

    ground_reports = {
        report["village_id"]: report
        for report in ground_data["ground_reports"]
    }

    village_statuses = {
        village["village_id"]: village
        for village in ground_data["village_statuses"]
    }

    # 3. Retrieve latest inventory

    inventory_data = None
    inventory_error = None

    try:

        inventory_data = get_monitoring_inventory(
            client,
            disaster_id
        )

    except Exception as error:

        inventory_error = str(error)

    # 4. Monitor each location

    monitoring_results = []
    failed_locations = []

    for location in locations:

        village_id = location["village_id"]

        verification = village_statuses.get(
            village_id,
            {}
        )

        try:

            automatic_data = monitor_flood(
                latitude=location["latitude"],
                longitude=location["longitude"],
                location=location["location"]
            )

            if "error" in automatic_data:

                raise ValueError(
                    automatic_data["error"]
                )

            ground_report = ground_reports.get(
                village_id
            )

            manual_report = None

            # Use only verified ground assessment data

            if (
                ground_report is not None
                and ground_report.get(
                    "ground_report_verified"
                ) is True
            ):

                manual_report = {
                    **ground_report,
                    "disaster_type": "Flood"
                }

            # 5. Combine automatic and manual data

            combined_data = combine_monitoring_data(
                automatic_data=automatic_data,
                manual_report=manual_report
            )

            if "error" in combined_data:

                raise ValueError(
                    combined_data["error"]
                )

            # 6. Attach verification information

            combined_data["village_id"] = village_id

            combined_data["verification_status"] = (
                verification.get(
                    "verification_status",
                    "Verification Required"
                )
            )

            combined_data["report_status"] = (
                combined_data["verification_status"]
            )

            combined_data["ground_report_verified"] = (
                manual_report is not None
            )

            combined_data["pending_update"] = (
                verification.get(
                    "pending_update",
                    False
                )
            )

            combined_data["approved_report_id"] = (
                ground_report["approved_report_id"]
                if manual_report is not None
                else None
            )

            combined_data["verified_by"] = (
                ground_report["verified_by"]
                if manual_report is not None
                else None
            )

            combined_data["verified_at"] = (
                ground_report["verified_at"]
                if manual_report is not None
                else None
            )

            combined_data["severity"] = (
                ground_report["severity"]
                if manual_report is not None
                else None
            )

            combined_data["severity_score"] = (
                ground_report["severity_score"]
                if manual_report is not None
                else None
            )

            combined_data["verification_reason"] = (
                verification.get("reason")
            )

            # Automatic allocation remains disabled

            combined_data[
                "eligible_for_automatic_allocation"
            ] = False

            monitoring_results.append(
                combined_data
            )

        except Exception as error:

            failed_locations.append({
                "village_id": village_id,
                "location": location["location"],
                "reason": str(error),
                "verification_status":
                    verification.get(
                        "verification_status",
                        "Verification Required"
                    )
            })

    # 7. Determine cycle status

    if not locations:

        status = "No Valid Monitoring Locations"

    elif not monitoring_results:

        status = "Monitoring Failed"

    elif (
        failed_locations
        or inventory_error
        or location_data["skipped_locations"]
        or ground_data["pending_reports"]
        or ground_data["pending_update_count"] > 0
        or any(
            result.get("monitoring_errors")
            for result in monitoring_results
        )
    ):

        status = "Monitoring Completed With Warnings"

    else:

        status = "Monitoring Completed"

    # 8. Return monitoring results

    return {
        "status": status,

        "disaster_id": disaster_id,

        "disaster_name":
            location_data["disaster_name"],

        "monitoring_mode":
            "Database-driven Hybrid",

        "monitoring_time": datetime.now(
            timezone.utc
        ).isoformat(),

        "monitored_locations":
            len(monitoring_results),

        "monitoring_results":
            monitoring_results,

        "skipped_locations":
            location_data["skipped_locations"],

        "failed_locations":
            failed_locations,

        "complete_ground_reports":
            ground_data["complete_report_count"],

        "verified_ground_reports":
            ground_data["verified_report_count"],

        "pending_ground_reports":
            ground_data["pending_reports"],

        "pending_update_count":
            ground_data["pending_update_count"],

        "all_ground_reports_verified":
            ground_data["all_ground_reports_verified"],

        "village_verification_statuses":
            ground_data["village_statuses"],

        "inventory_data":
            inventory_data,

        "inventory_error":
            inventory_error,

        "automatic_allocation_enabled": False,

        "allocation_result": None
    }
    