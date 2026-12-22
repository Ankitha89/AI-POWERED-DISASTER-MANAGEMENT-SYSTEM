from severity_assessment.severity import assess_severity


def validate_approved_ground_reports(
    client,
    disaster_id,
    villages
):

    if not villages:
        raise ValueError("No affected villages found")

    verified_villages = []
    blocked_villages = []

    for village in villages:

        village_id = village["id"]
        village_name = village["village_name"]

        approved_report_id = village.get(
            "approved_report_id"
        )

        # 1. Check approved report reference

        if not approved_report_id:

            blocked_villages.append({
                "village_id": village_id,
                "village_name": village_name,
                "reason": "No approved ground report"
            })

            continue

        # 2. Retrieve referenced ground report

        reports = (
            client.table("ground_reports")
            .select("*")
            .eq("id", approved_report_id)
            .eq("village_id", village_id)
            .eq("disaster_id", disaster_id)
            .execute()
        ).data

        if len(reports) != 1:

            blocked_villages.append({
                "village_id": village_id,
                "village_name": village_name,
                "reason": "Invalid approved report reference"
            })

            continue

        report = reports[0]

        # 3. Check Government verification

        if (
            report["status"] != "approved"
            or not report["verified_by"]
            or not report["verified_at"]
        ):

            blocked_villages.append({
                "village_id": village_id,
                "village_name": village_name,
                "reason": "Ground report is not verified"
            })

            continue

        # 4. Ensure latest approved report is used

        latest_approved = (
            client.table("ground_reports")
            .select("id")
            .eq("village_id", village_id)
            .eq("disaster_id", disaster_id)
            .eq("status", "approved")
            .order("submitted_at", desc=True)
            .order("id", desc=True)
            .limit(1)
            .execute()
        ).data

        if (
            not latest_approved
            or latest_approved[0]["id"] != approved_report_id
        ):

            blocked_villages.append({
                "village_id": village_id,
                "village_name": village_name,
                "reason": "Outdated approved report reference"
            })

            continue

        # 5. Compare village data with approved report

        verified_fields = [
            "affected_population",
            "injured_people",
            "infrastructure_damage",
            "hazard_intensity"
        ]

        mismatched_fields = [
            field for field in verified_fields
            if village.get(field) != report.get(field)
        ]

        if mismatched_fields:

            blocked_villages.append({
                "village_id": village_id,
                "village_name": village_name,
                "reason": "Village data differs from approved report",
                "mismatched_fields": mismatched_fields
            })

            continue

        # 6. Validate current population limit

        population = village.get("population")

        if (
            population is not None
            and report["affected_population"] > population
        ):

            blocked_villages.append({
                "village_id": village_id,
                "village_name": village_name,
                "reason": "Affected population exceeds population"
            })

            continue

        # 7. Verify severity consistency

        severity_result = assess_severity(
            report["affected_population"],
            report["injured_people"],
            report["infrastructure_damage"],
            report["hazard_intensity"]
        )

        expected_severity = (
            severity_result["severity"].lower()
        )

        if expected_severity == "moderate":
            expected_severity = "medium"

        if village["severity"] != expected_severity:

            blocked_villages.append({
                "village_id": village_id,
                "village_name": village_name,
                "reason": "Village severity is inconsistent"
            })

            continue

        # 8. Check for newer pending reports

        pending_reports = (
            client.table("ground_reports")
            .select("id")
            .eq("village_id", village_id)
            .eq("disaster_id", disaster_id)
            .eq("status", "pending")
            .gte("submitted_at", report["submitted_at"])
            .execute()
        ).data

        # 9. Store verification result

        verified_villages.append({
            "village_id": village_id,
            "village_name": village_name,
            "approved_report_id": approved_report_id,
            "verification_status": "approved",
            "verified_by": report["verified_by"],
            "verified_at": report["verified_at"],
            "pending_update": bool(pending_reports),
            "severity": severity_result["severity"],
            "severity_score": severity_result["total_score"]
        })

    # 10. Return disaster verification summary

    return {
        "disaster_id": disaster_id,
        "total_villages": len(villages),
        "verified_count": len(verified_villages),
        "blocked_count": len(blocked_villages),
        "allocation_allowed": len(blocked_villages) == 0,
        "verified_villages": verified_villages,
        "blocked_villages": blocked_villages
    }