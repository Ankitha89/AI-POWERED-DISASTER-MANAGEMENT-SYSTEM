from database.supabase_client import get_supabase_client
from database.data_service import (
    get_disasters,
    get_affected_villages,
    get_relief_centres,
    get_inventory,
    get_roads
)
from getpass import getpass

supabase = get_supabase_client()

email = input("Government account email: ")
password = getpass("Government account password: ")

try:
    supabase.auth.sign_in_with_password({
        "email": email,
        "password": password
    })

    print("\nAuthentication successful")

except Exception as e:
    print("Authentication failed:", e)
    raise SystemExit(1)

services = {
    "Disasters": get_disasters,
    "Affected Villages": get_affected_villages,
    "Relief Centres": get_relief_centres,
    "Inventory": get_inventory,
    "Roads": get_roads
}

for name, service in services.items():
    try:
        records = service(supabase)
        print(f"\n{name}:")
        print(f"Records retrieved: {len(records)}")

        if records:
            print("Available fields:", list(records[0].keys()))

    except Exception as e:
        print(f"{name}: Failed - {e}")