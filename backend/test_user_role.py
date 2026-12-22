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

    user_id = response.user.id

    profile = supabase.table("profiles") \
        .select("role,status,requested_role") \
        .eq("id", user_id) \
        .execute()

    print("\nUser profile:", profile.data)

    role = supabase.rpc("current_user_role").execute()

    print("Effective database role:", role.data)

except Exception as e:
    print("Error:", e)