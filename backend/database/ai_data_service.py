
from database.ai_data_mapper import (
    map_supabase_villages,
    map_supabase_inventory
)

from database.ground_report_validator import (
    validate_approved_ground_reports
)


def get_disaster_ai_data(client, disaster_id):

    # 1. Retrieve disaster

    disasters = (
        client.table("disasters")
        .select("*")
        .eq("id", disaster_id)
        .execute()
    ).data

    if len(disasters) != 1:
        raise ValueError("Disaster not found")

    disaster = disasters[0]

    if disaster["status"] != "active":
        raise ValueError("Disaster is not active")

    # 2. Retrieve affected villages

    villages = (
        client.table("affected_villages")
        .select("*")
        .eq("disaster_id", disaster_id)
        .execute()
    ).data

    if not villages:
        raise ValueError("No affected villages found")

    # 3. Validate Government-approved ground reports

    verification = validate_approved_ground_reports(
        client,
        disaster_id,
        villages
    )

    if not verification["allocation_allowed"]:

        blocked_names = ", ".join(
            village["village_name"]
            for village in verification["blocked_villages"]
        )

        raise ValueError(
            "Ground report verification required for: "
            + blocked_names
        )

    village_ids = [v["id"] for v in villages]

    # 4. Retrieve connected roads

    roads = (
        client.table("roads")
        .select("*")
        .in_("village_id", village_ids)
        .execute()
    ).data

    if not roads:
        raise ValueError("No connected roads found")

    # 5. Identify relief centres

    centre_ids = list({
        road["relief_centre_id"]
        for road in roads
        if road.get("relief_centre_id")
    })

    if not centre_ids:
        raise ValueError("No connected relief centres")

    # 6. Retrieve relief centres

    centres = (
        client.table("relief_centres")
        .select("*")
        .in_("id", centre_ids)
        .execute()
    ).data

    if {c["id"] for c in centres} != set(centre_ids):
        raise ValueError("Incomplete relief centre data")

    active_centres = [
        centre for centre in centres
        if centre["status"] == "active"
    ]

    active_centre_ids = [
        centre["id"]
        for centre in active_centres
    ]

    if not active_centre_ids:
        raise ValueError("No active relief centres")

    # 7. Validate pooled allocation assumptions

    open_connections = {
        (road["village_id"], road["relief_centre_id"])
        for road in roads
        if road["accessibility"] == "open"
    }

    required_connections = {
        (village_id, centre_id)
        for village_id in village_ids
        for centre_id in active_centre_ids
    }

    if not required_connections.issubset(open_connections):
        raise ValueError(
            "Pooled allocation requires open connections "
            "between all villages and selected centres. "
            "Route-aware allocation is not yet supported."
        )

    # 8. Retrieve inventory

    inventory = (
        client.table("inventory")
        .select("*")
        .in_("relief_centre_id", active_centre_ids)
        .execute()
    ).data

    if not inventory:
        raise ValueError("No inventory records found")

    # 9. Convert database records into AI inputs

    mapped_villages = map_supabase_villages(villages)

    mapped_inventory = map_supabase_inventory(
        inventory,
        active_centre_ids
    )

    # 10. Return complete verified AI input

    return {
        "disaster": disaster,
        "villages": mapped_villages,
        "inventory": mapped_inventory,
        "relief_centres": active_centres,
        "roads": roads,
        "ground_report_verification": verification
    }
