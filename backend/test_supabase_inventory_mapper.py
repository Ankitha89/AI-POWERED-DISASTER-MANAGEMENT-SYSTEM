
from database.supabase_client import get_supabase_client
from database.authorization import require_government
from database.data_service import get_inventory
from database.ai_data_mapper import map_supabase_inventory
from getpass import getpass
from copy import deepcopy
import json

email = input("Enter Government account email: ").strip()
password = getpass("Enter password: ")

supabase = get_supabase_client()

auth = supabase.auth.sign_in_with_password({
    "email": email,
    "password": password
})

token = auth.session.access_token
client = require_government(token)

print("\nGovernment authorization verified.")

# Retrieve test relief centres

response = (
    client.table("relief_centres")
    .select("id, centre_name")
    .in_("centre_name", [
        "TEST Relief Centre A",
        "TEST Relief Centre B"
    ])
    .execute()
)

centres = response.data

assert len(centres) == 2
assert len({c["centre_name"] for c in centres}) == 2

centre_ids = [centre["id"] for centre in centres]

print("\nTEST RELIEF CENTRES")

for centre in centres:
    print(centre["centre_name"], centre["id"])

# Retrieve inventory

records = get_inventory(client)

test_records = [
    record for record in records
    if record["relief_centre_id"] in centre_ids
]

print("\nInventory records retrieved:", len(test_records))

assert len(test_records) == 6

# Convert database records into AI input

mapped_inventory = map_supabase_inventory(
    test_records,
    centre_ids
)

print("\nMAPPED INVENTORY")
print(json.dumps(mapped_inventory, indent=4))

assert mapped_inventory == {
    "food": 3000,
    "water": 3000,
    "medical": 20
}

print("\nInventory mapping: PASSED")

# Validation tests

def expect_rejection(name, records):

    try:
        map_supabase_inventory(records, centre_ids)

    except ValueError as error:
        print(f"{name}: PASSED")
        print("Reason:", error)

    else:
        raise AssertionError(
            f"{name}: FAILED"
        )


# Test 1: Negative quantity

invalid = deepcopy(test_records)
invalid[0]["quantity"] = -100

expect_rejection("Negative quantity", invalid)

# Test 2: Incorrect unit

invalid = deepcopy(test_records)
invalid[0]["unit"] = "invalid_unit"

expect_rejection("Incorrect unit", invalid)

# Test 3: Missing resource

invalid = deepcopy(test_records)
invalid.pop()

expect_rejection("Missing resource", invalid)

# Test 4: Duplicate inventory

invalid = deepcopy(test_records)
invalid.append(deepcopy(invalid[0]))

expect_rejection("Duplicate inventory", invalid)

# Test 5: Unknown quantity

invalid = deepcopy(test_records)
invalid[0]["quantity"] = None

expect_rejection("Unknown quantity", invalid)

# Test 6: Confirmed zero stock

zero_stock = deepcopy(test_records)

for record in zero_stock:
    if record["resource_name"] == "Food":
        record["quantity"] = 0

result = map_supabase_inventory(
    zero_stock,
    centre_ids
)

assert result["food"] == 0

print("Confirmed zero stock: PASSED")

print("\nALL INVENTORY MAPPER TESTS PASSED.")
