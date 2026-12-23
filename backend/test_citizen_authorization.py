from getpass import getpass
from database.supabase_client import get_supabase_client
from database.authorization import (
    require_government,
    require_ground_report_user
)

supabase = get_supabase_client()

email = "citizen-test@example.com"
print("Citizen account:", email)
password = getpass("Enter citizen password: ")

auth = supabase.auth.sign_in_with_password({
    "email": email,
    "password": password
})

token = auth.session.access_token
print("Citizen login: PASSED")

client, user_id, role = require_ground_report_user(token)

assert role == "citizen", f"Unexpected role: {role}"

print("Citizen role verification: PASSED")
print("Approved citizen access: PASSED")

try:
    require_government(token)
except PermissionError:
    print("Government access restriction: PASSED")
else:
    raise AssertionError("Citizen received government access")

print("ALL CITIZEN AUTHORIZATION TESTS PASSED.")