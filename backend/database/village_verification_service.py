from database.ground_report_validator import (
    validate_approved_ground_reports
)


def get_village_verification(client, disaster_id):

    disaster_id = str(disaster_id)

    # 1. Retrieve the disaster

    disasters = (
        client.table("disasters")
        .select("id,name,status")
        .eq("id", disaster_id)
        .execute()
    ).data

    if len(disasters) != 1:
        raise ValueError("Disaster not found")

    disaster = disasters[0]

    # 2. Retrieve registered villages

    villages = (
        client.table("affected_villages")
        .select("*")
        .eq("disaster_id", disaster_id)
        .order("id")
        .execute()
    ).data

    # 3. Handle disasters without registered villages

    if not villages:

        return {
            "disaster_id": disaster_id,
            "disaster_name": disaster["name"],
            "disaster_status": disaster["status"],
            "total_villages": 0,
            "verified_count": 0,
            "blocked_count": 0,
            "pending_update_count": 0,
            "all_ground_reports_verified": False,
            "verified_villages": [],
            "blocked_villages": [],
            "verification_only": True,
            "allocation_readiness_checked": False
        }

    # 4. Reuse existing ground report validator

    verification = validate_approved_ground_reports(
        client,
        disaster_id,
        villages
    )

    # 5. Count verified villages with pending updates

    pending_update_count = sum(
        1
        for village in verification["verified_villages"]
        if village.get("pending_update") is True
    )

    # 6. Return read-only verification results

    return {
        "disaster_id": disaster_id,
        "disaster_name": disaster["name"],
        "disaster_status": disaster["status"],
        "total_villages": verification["total_villages"],
        "verified_count": verification["verified_count"],
        "blocked_count": verification["blocked_count"],
        "pending_update_count": pending_update_count,
        "all_ground_reports_verified": (
            verification["blocked_count"] == 0
        ),
        "verified_villages": (
            verification["verified_villages"]
        ),
        "blocked_villages": (
            verification["blocked_villages"]
        ),
        "verification_only": True,
        "allocation_readiness_checked": False
    }