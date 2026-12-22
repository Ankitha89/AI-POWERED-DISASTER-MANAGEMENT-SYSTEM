
from database.supabase_client import get_supabase_client
from database.authorization import require_government
from getpass import getpass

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

test_inventory = {
    "TEST Relief Centre A": [
        ("Food", 2000, "meals"),
        ("Water", 2000, "litres"),
        ("Medical Kits", 12, "kits")
    ],
    "TEST Relief Centre B": [
        ("Food", 1000, "meals"),
        ("Water", 1000, "litres"),
        ("Medical Kits", 8, "kits")
    ]
}

totals = {
    "Food": 0,
    "Water": 0,
    "Medical Kits": 0
}

for centre_name, resources in test_inventory.items():

    response = (
        client.table("relief_centres")
        .select("id, centre_name")
        .eq("centre_name", centre_name)
        .execute()
    )

    if len(response.data) != 1:
        raise ValueError(
            f"Expected exactly one centre: {centre_name}"
        )

    centre_id = response.data[0]["id"]

    print(f"\nProcessing {centre_name}")

    for resource_name, quantity, unit in resources:

        existing = (
            client.table("inventory")
            .select("*")
            .eq("relief_centre_id", centre_id)
            .eq("resource_name", resource_name)
            .execute()
        )

        if not existing.data:

            client.table("inventory").insert({
                "relief_centre_id": centre_id,
                "resource_name": resource_name,
                "quantity": quantity,
                "unit": unit
            }).execute()

            print(f"{resource_name}: inserted")

        else:
            print(f"{resource_name}: already exists")

        verified = (
            client.table("inventory")
            .select("*")
            .eq("relief_centre_id", centre_id)
            .eq("resource_name", resource_name)
            .execute()
        )

        assert len(verified.data) == 1

        record = verified.data[0]

        assert record["quantity"] == quantity
        assert record["unit"] == unit

        totals[resource_name] += record["quantity"]

        print(f"Verified: {quantity} {unit}")

print("\nTOTAL TEST INVENTORY")

for resource, quantity in totals.items():
    print(f"{resource}: {quantity}")

assert totals == {
    "Food": 3000,
    "Water": 3000,
    "Medical Kits": 20
}

print("\nAll six inventory records verified successfully.")
