from math import isfinite

from database.ai_data_mapper import (
    map_supabase_village,
    map_supabase_inventory
)

from database.ground_report_validator import (
    validate_approved_ground_reports
)


# ==========================================
# 1. MONITORING LOCATIONS
# ==========================================

def get_monitoring_locations(client, disaster_id):

    disasters = (
        client.table("disasters")
        .select("id,name,disaster_type,status")
        .eq("id", disaster_id)
        .execute()
    ).data

    if len(disasters) != 1:
        raise ValueError("Disaster not found")

    disaster = disasters[0]

    if disaster["status"] != "active":
        raise ValueError("Disaster is not active")

    if disaster["disaster_type"].strip().lower() != "flood":
        raise ValueError(
            "Automatic monitoring currently supports floods only"
        )

    villages = (
        client.table("affected_villages")
        .select("id,village_name,latitude,longitude")
        .eq("disaster_id", disaster_id)
        .execute()
    ).data

    locations = []
    skipped_locations = []

    for village in villages:

        name = village["village_name"]
        latitude = village["latitude"]
        longitude = village["longitude"]

        if (
            type(latitude) not in (int, float)
            or type(longitude) not in (int, float)
            or not isfinite(latitude)
            or not isfinite(longitude)
            or not -90 <= latitude <= 90
            or not -180 <= longitude <= 180
        ):

            skipped_locations.append({
                "village_id": village["id"],
                "location": name,
                "reason": "Missing or invalid coordinates"
            })

            continue

        locations.append({
            "village_id": village["id"],
            "location": name,
            "latitude": latitude,
            "longitude": longitude
        })

    return {
        "disaster_id": disaster_id,
        "disaster_name": disaster["name"],
        "locations": locations,
        "skipped_locations": skipped_locations
    }


# ==========================================
# 2. VERIFIED GROUND REPORTS
# ==========================================

def get_monitoring_ground_reports(client, disaster_id):

    records = (
        client.table("affected_villages")
        .select("*")
        .eq("disaster_id", disaster_id)
        .execute()
    ).data

    ground_reports = []
    pending_reports = []
    village_statuses = []

    if not records:

        return {
            "disaster_id": disaster_id,
            "ground_reports": [],
            "pending_reports": [],
            "village_statuses": [],
            "complete_report_count": 0,
            "pending_report_count": 0,
            "verified_report_count": 0,
            "pending_update_count": 0,
            "all_ground_reports_verified": False
        }

    # Reuse existing ground report validator

    verification = validate_approved_ground_reports(
        client,
        disaster_id,
        records
    )

    verified_lookup = {
        village["village_id"]: village
        for village in verification["verified_villages"]
    }

    blocked_lookup = {
        village["village_id"]: village
        for village in verification["blocked_villages"]
    }

    pending_update_count = 0

    for record in records:

        village_id = record["id"]
        village_name = record["village_name"]

        verified = verified_lookup.get(village_id)

        # ----------------------------------
        # CASE 1: Valid approved ground report
        # ----------------------------------

        if verified is not None:

            village = map_supabase_village(record)

            pending_update = verified["pending_update"]

            if pending_update:

                status = "Verified - Update Pending"
                pending_update_count += 1

            else:

                status = "Verified Ground Report"

            report = {
                "village_id": village_id,
                "disaster_id": disaster_id,
                "location": village_name,

                "population_affected":
                    village["population_affected"],

                "injured_people":
                    village["injured_people"],

                "infrastructure_damage":
                    village["infrastructure_damage"],

                "hazard_intensity":
                    village["hazard_intensity"],

                "severity": verified["severity"],

                "severity_score":
                    verified["severity_score"],

                "data_status": "Complete",

                "verification_status": status,

                "approved_report_id":
                    verified["approved_report_id"],

                "verified_by":
                    verified["verified_by"],

                "verified_at":
                    verified["verified_at"],

                "pending_update": pending_update,

                "ground_report_verified": True,

                "eligible_for_automatic_allocation": False
            }

            ground_reports.append(report)

            village_statuses.append({
                "village_id": village_id,
                "location": village_name,
                "verification_status": status,
                "ground_report_verified": True,
                "pending_update": pending_update,
                "approved_report_id":
                    verified["approved_report_id"]
            })

            continue

        # ----------------------------------
        # CASE 2: Unverified or invalid report
        # ----------------------------------

        blocked = blocked_lookup.get(village_id, {})

        reason = blocked.get(
            "reason",
            "Ground report verification required"
        )

        latest_reports = (
            client.table("ground_reports")
            .select("id,status,submitted_at")
            .eq("village_id", village_id)
            .eq("disaster_id", disaster_id)
            .order("submitted_at", desc=True)
            .order("id", desc=True)
            .limit(1)
            .execute()
        ).data

        latest_report = (
            latest_reports[0]
            if latest_reports
            else None
        )

        if reason != "No approved ground report":

            status = "Verification Required"

        elif latest_report is None:

            status = "Awaiting Ground Report"

        elif latest_report["status"] == "pending":

            status = "Awaiting Government Verification"

        elif latest_report["status"] == "rejected":

            status = "Ground Report Rejected"

        else:

            status = "Verification Required"

        pending = {
            "village_id": village_id,
            "location": village_name,
            "data_status": "Unverified",
            "verification_status": status,
            "ground_report_verified": False,
            "pending_update": False,
            "reason": reason,
            "latest_report_id": (
                latest_report["id"]
                if latest_report
                else None
            ),
            "latest_report_status": (
                latest_report["status"]
                if latest_report
                else None
            ),
            "eligible_for_automatic_allocation": False
        }

        pending_reports.append(pending)
        village_statuses.append(pending.copy())

    return {
        "disaster_id": disaster_id,
        "ground_reports": ground_reports,
        "pending_reports": pending_reports,
        "village_statuses": village_statuses,
        "complete_report_count": len(ground_reports),
        "pending_report_count": len(pending_reports),
        "verified_report_count": len(ground_reports),
        "pending_update_count": pending_update_count,
        "all_ground_reports_verified":
            verification["allocation_allowed"]
    }


# ==========================================
# 3. MONITORING INVENTORY
# ==========================================

def get_monitoring_inventory(client, disaster_id):

    disasters = (
        client.table("disasters")
        .select("id,name,status")
        .eq("id", disaster_id)
        .execute()
    ).data

    if len(disasters) != 1:
        raise ValueError("Disaster not found")

    disaster = disasters[0]

    if disaster["status"] != "active":
        raise ValueError("Disaster is not active")

    villages = (
        client.table("affected_villages")
        .select("id")
        .eq("disaster_id", disaster_id)
        .execute()
    ).data

    village_ids = [
        village["id"]
        for village in villages
    ]

    if not village_ids:
        raise ValueError("No affected villages found")

    roads = (
        client.table("roads")
        .select("*")
        .in_("village_id", village_ids)
        .execute()
    ).data

    centre_ids = sorted({
        road["relief_centre_id"]
        for road in roads
        if road.get("relief_centre_id")
    })

    if not centre_ids:
        raise ValueError("No connected relief centres")

    centres = (
        client.table("relief_centres")
        .select("*")
        .in_("id", centre_ids)
        .execute()
    ).data

    if {centre["id"] for centre in centres} != set(centre_ids):
        raise ValueError("Incomplete relief centre data")

    active_centres = [
        centre
        for centre in centres
        if centre["status"] == "active"
    ]

    active_centre_ids = [
        centre["id"]
        for centre in active_centres
    ]

    if not active_centre_ids:
        raise ValueError("No active relief centres")

    inventory = (
        client.table("inventory")
        .select("*")
        .in_("relief_centre_id", active_centre_ids)
        .execute()
    ).data

    if not inventory:
        raise ValueError("No inventory records found")

    mapped_inventory = map_supabase_inventory(
        inventory,
        active_centre_ids
    )

    return {
        "disaster_id": disaster_id,
        "disaster_name": disaster["name"],
        "inventory": mapped_inventory,
        "active_relief_centres": active_centres,
        "active_centre_count": len(active_centres),
        "inventory_record_count": len(inventory),
        "inventory_mode": "Pooled",
        "allocation_ready": False,
        "monitoring_only": True
    }