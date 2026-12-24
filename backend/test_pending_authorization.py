from getpass import getpass
from database.supabase_client import get_supabase_client
from database.authorization import (
    require_government,
    require_ground_report_user
)

client = get_supabase_client()

email = input("Pending account email: ")
password = getpass("Password: ")

auth = client.auth.sign_in_with_password({
    "email": email,
    "password": password
})

token = auth.session.access_token

profile = client.table("profiles").select(
    "role,status"
).eq("id", auth.user.id).single().execute().data

assert profile["status"] == "pending"
print("Pending account confirmed: PASSED")

for check in [require_government, require_ground_report_user]:
    try:
        check(token)
    except PermissionError:
        print(check.__name__, "restriction: PASSED")
    else:
        raise AssertionError("Unauthorized access allowed")

print("ALL PENDING AUTHORIZATION TESTS PASSED")