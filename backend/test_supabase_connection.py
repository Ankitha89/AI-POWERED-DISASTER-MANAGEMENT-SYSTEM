from database.supabase_client import get_supabase_client

tables = [
    "disasters",
    "affected_villages",
    "inventory",
    "relief_centres",
    "roads"
]

try:
    supabase = get_supabase_client()

    for table in tables:
        try:
            supabase.table(table).select("*").limit(1).execute()
            print(f"{table}: Query successful")
        except Exception as e:
            print(f"{table}: Query failed - {e}")

except Exception as e:
    print(f"Connection failed: {e}")