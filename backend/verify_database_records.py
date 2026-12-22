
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

tables = [
    "disasters",
    "affected_villages",
    "relief_centres",
    "inventory",
    "roads"
]

print("\nDATABASE RECORD VERIFICATION")
print("-" * 45)

for table in tables:

    response = (
        client.table(table)
        .select("id", count="exact")
        .limit(1)
        .execute()
    )

    count = response.count

    print(f"\nTable: {table}")
    print(f"Total records: {count}")

    if count is None:
        print("Status: Count unavailable")

    elif count == 0:
        print("Status: No records available")

    else:
        print("Status: Records available")

print("\nDatabase verification completed.")
