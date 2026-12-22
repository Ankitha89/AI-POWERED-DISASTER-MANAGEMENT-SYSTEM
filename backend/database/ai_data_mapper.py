from severity_assessment.severity import assess_severity


def map_village_data(record):

    population = int(record["population_affected"])
    injured = int(record["injured_people"])
    damage = float(record["infrastructure_damage"])
    hazard = float(record["hazard_intensity"])

    if population < 0 or not 0 <= injured <= population:
        raise ValueError("Invalid population or injuries")

    if not 0 <= damage <= 10 or not 0 <= hazard <= 10:
        raise ValueError("Invalid damage or hazard score")

    severity_result = assess_severity(
        population,
        injured,
        damage,
        hazard
    )

    return {
        "location": record["location"],
        "population_affected": population,
        "injured_people": injured,
        "infrastructure_damage": damage,
        "hazard_intensity": hazard,
        "severity": severity_result["severity"],
        "severity_score": severity_result["total_score"]
    }


def map_multiple_villages(records):

    return [
        map_village_data(record)
        for record in records
    ]
    
def map_inventory_data(record):

    if not isinstance(record, dict):
        raise ValueError("Invalid inventory record")

    inventory = {}

    for resource in ["food", "water", "medical"]:

        if resource not in record or record[resource] is None:
            raise ValueError(f"Missing inventory: {resource}")

        quantity = record[resource]

        if type(quantity) is not int or quantity < 0:
            raise ValueError(f"Invalid inventory: {resource}")

        inventory[resource] = quantity

    return inventory

def map_supabase_village(record):

    if not isinstance(record, dict):
        raise ValueError("Invalid village record")

    required_fields = [
        "village_name",
        "affected_population",
        "injured_people",
        "infrastructure_damage",
        "hazard_intensity"
    ]

    for field in required_fields:
        if field not in record or record[field] is None:
            raise ValueError(f"Missing required field: {field}")

    name = record["village_name"]
    population = record["affected_population"]
    injured = record["injured_people"]
    damage = record["infrastructure_damage"]
    hazard = record["hazard_intensity"]

    if not isinstance(name, str) or not name.strip():
        raise ValueError("Invalid village name")

    if type(population) is not int or population < 0:
        raise ValueError("Invalid affected population")

    if type(injured) is not int or not 0 <= injured <= population:
        raise ValueError("Invalid injured people count")

    if type(damage) not in (int, float) or not 0 <= damage <= 10:
        raise ValueError("Invalid infrastructure damage")

    if type(hazard) not in (int, float) or not 0 <= hazard <= 10:
        raise ValueError("Invalid hazard intensity")

    ai_record = {
        "location": name.strip(),
        "population_affected": population,
        "injured_people": injured,
        "infrastructure_damage": damage,
        "hazard_intensity": hazard
    }

    result = map_village_data(ai_record)

    result["village_id"] = record.get("id")
    result["disaster_id"] = record.get("disaster_id")
    result["district"] = record.get("district")

    return result


def map_supabase_villages(records):

    return [
        map_supabase_village(record)
        for record in records
    ]

def map_supabase_inventory(records, centre_ids):

    resource_mapping = {
        "Food": ("food", "meals"),
        "Water": ("water", "litres"),
        "Medical Kits": ("medical", "kits")
    }

    if not isinstance(records, list):
        raise ValueError("Invalid inventory records")

    selected_centres = set(centre_ids)

    if not selected_centres:
        raise ValueError("No relief centres selected")

    totals = {
        "food": 0,
        "water": 0,
        "medical": 0
    }

    seen = set()

    for record in records:

        if not isinstance(record, dict):
            raise ValueError("Invalid inventory record")

        centre_id = record.get("relief_centre_id")

        if centre_id not in selected_centres:
            continue

        resource_name = record.get("resource_name")
        quantity = record.get("quantity")
        unit = record.get("unit")

        if resource_name not in resource_mapping:
            raise ValueError(
                f"Unsupported resource: {resource_name}"
            )

        resource_key, expected_unit = (
            resource_mapping[resource_name]
        )

        if unit != expected_unit:
            raise ValueError(
                f"Invalid unit for {resource_name}: {unit}"
            )

        if type(quantity) is not int or quantity < 0:
            raise ValueError(
                f"Invalid quantity for {resource_name}"
            )

        record_key = (centre_id, resource_name)

        if record_key in seen:
            raise ValueError(
                f"Duplicate inventory: {record_key}"
            )

        seen.add(record_key)

        totals[resource_key] += quantity

    for centre_id in selected_centres:

        for resource_name in resource_mapping:

            if (centre_id, resource_name) not in seen:
                raise ValueError(
                    f"Missing {resource_name} "
                    f"for centre {centre_id}"
                )

    return map_inventory_data(totals)
