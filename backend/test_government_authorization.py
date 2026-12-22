from getpass import getpass

from database.supabase_client import (
    get_supabase_client,
    get_authenticated_client
)

email = input("Government email: ")
password = getpass("Government password: ")

supabase = get_supabase_client()

session = supabase.auth.sign_in_with_password({
    "email": email,
    "password": password
}).session

client = get_authenticated_client(
    session.access_token
)

role = client.rpc(
    "current_user_role"
).execute().data

approved = client.rpc(
    "is_approved_government"
).execute().data

print("\nCurrent user role:", role)
print("Approved Government:", approved)

assert role == "government"
assert approved is True

print("\nGOVERNMENT AUTHORIZATION REGRESSION TEST PASSED")