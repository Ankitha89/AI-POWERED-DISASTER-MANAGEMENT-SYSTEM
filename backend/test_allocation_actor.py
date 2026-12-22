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

approved = client.rpc(
    "is_approved_government"
).execute().data

actor_id = client.rpc(
    "allocation_actor_id"
).execute().data

print("\nGovernment approved:", approved)
print("Allocation actor ID:", actor_id)

assert approved is True
assert actor_id == str(session.user.id)

print("\nALLOCATION ACTOR TEST PASSED")