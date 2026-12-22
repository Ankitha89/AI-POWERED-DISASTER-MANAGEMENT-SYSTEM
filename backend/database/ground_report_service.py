from uuid import UUID
from math import isfinite

from hybrid_monitoring.report_handler import (
    submit_disaster_report
)


def create_ground_report(
    client,
    disaster_id,
    village_id,
    affected_population,
    injured_people,
    infrastructure_damage,
    hazard_intensity,
    description=None
):

    # Validate identifiers

    disaster_id = str(UUID(str(disaster_id)))
    village_id = str(UUID(str(village_id)))

    # Validate population

    if (
        type(affected_population) is not int
        or affected_population < 0
    ):
        raise ValueError("Invalid affected population")

    # Validate injured people

    if (
        type(injured_people) is not int
        or not 0 <= injured_people <= affected_population
    ):
        raise ValueError("Invalid injured people count")

    # Validate damage and hazard scores

    for name, value in [
        ("Infrastructure damage", infrastructure_damage),
        ("Hazard intensity", hazard_intensity)
    ]:

        if (
            type(value) not in (int, float)
            or not isfinite(value)
            or not 0 <= value <= 10
        ):
            raise ValueError(f"Invalid {name}")

    # Validate description

    if description is not None:

        if not isinstance(description, str):
            raise ValueError("Invalid description")

        description = description.strip()

        if len(description) > 2000:
            raise ValueError("Description is too long")

    # Retrieve disaster

    disasters = (
        client.table("disasters")
        .select("id, disaster_type, status")
        .eq("id", disaster_id)
        .execute()
    ).data

    if not disasters:
        raise ValueError("Disaster not found")

    disaster = disasters[0]

    if disaster["status"] != "active":
        raise ValueError("Disaster is not active")

    # Retrieve associated village

    villages = (
        client.table("affected_villages")
        .select("id, village_name, population")
        .eq("id", village_id)
        .eq("disaster_id", disaster_id)
        .execute()
    ).data

    if not villages:
        raise ValueError(
            "Village does not belong to this disaster"
        )

    village = villages[0]

    # Validate against known village population

    population = village["population"]

    if population is not None:

        if affected_population > population:
            raise ValueError(
                "Affected population exceeds village population"
            )

    # Reuse existing ground report handler

    report = submit_disaster_report(
        disaster_type=disaster["disaster_type"],
        location=village["village_name"],
        population_affected=affected_population,
        injured_people=injured_people,
        infrastructure_damage=infrastructure_damage,
        hazard_intensity=hazard_intensity
    )

    if "error" in report:
        raise ValueError(report["error"])

    # Prepare database record

    record = {
        "disaster_id": disaster_id,
        "village_id": village_id,
        "affected_population": report["population_affected"],
        "injured_people": report["injured_people"],
        "infrastructure_damage": report["infrastructure_damage"],
        "hazard_intensity": report["hazard_intensity"],
        "description": description
    }

    # Store report in Supabase

    response = (
        client.table("ground_reports")
        .insert(record)
        .execute()
    )

    if not response.data:
        raise ValueError("Ground report was not saved")

    return response.data[0]
def verify_ground_report(
    client,
    report_id,
    decision,
    notes=None
):

    # Validate report ID

    report_id = str(UUID(str(report_id)))

    # Validate verification decision

    if decision not in ("approved", "rejected"):
        raise ValueError(
            "Decision must be approved or rejected"
        )

    # Validate verification notes

    if notes is not None:

        if not isinstance(notes, str):
            raise ValueError("Invalid verification notes")

        notes = notes.strip()

        if len(notes) > 2000:
            raise ValueError(
                "Verification notes are too long"
            )

    # Rejection requires a reason

    if decision == "rejected" and not notes:
        raise ValueError("Rejection reason is required")

    # Call Supabase verification function

    response = client.rpc(
        "verify_ground_report",
        {
            "p_report_id": report_id,
            "p_decision": decision,
            "p_notes": notes
        }
    ).execute()

    result = response.data

    # Validate database response

    if not isinstance(result, dict):
        raise RuntimeError(
            "Invalid verification response"
        )

    if result.get("status") != "success":
        raise RuntimeError(
            "Ground report verification failed"
        )

    return result