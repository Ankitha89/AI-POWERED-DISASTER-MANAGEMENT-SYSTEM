from database.supabase_client import get_supabase_client
from getpass import getpass

supabase = get_supabase_client()

email = input("Government account email: ")
password = getpass("Government account password: ")

try:
    response = supabase.auth.sign_in_with_password({
        "email": email,
        "password": password
    })

    print("\nAuthentication successful")

except Exception as e:
    print("Authentication failed:", e)
    raise SystemExit(1)

tables = [
    "profiles",
    "disasters",
    "affected_villages",
    "relief_centres",
    "roads",
    "inventory"
]

print("\nTesting authenticated database access...\n")

for table in tables:
    try:
        result = supabase.table(table).select("*").limit(1).execute()

        print(f"{table}: Query successful")
        print(f"Records returned: {len(result.data)}")

    except Exception as e:
        print(f"{table}: Query failed - {e}")