from getpass import getpass
from database.supabase_client import get_supabase_client
from database.authorization import require_ground_report_user

supabase = get_supabase_client()

email = "citizen-test@example.com"
password = getpass("Citizen password: ")

auth = supabase.auth.sign_in_with_password({
    "email": email,
    "password": password
})

client, user_id, role = require_ground_report_user(
    auth.session.access_token
)

assert role == "citizen"
print("Citizen authentication: PASSED")

reports = client.table("ground_reports").select(
    "id,submitted_by,status"
).execute().data

assert all(
    str(report["submitted_by"]) == str(user_id)
    for report in reports
)

print("Visible own reports:", len(reports))

other_reports = client.table("ground_reports").select(
    "id"
).neq("submitted_by", str(user_id)).execute().data

assert len(other_reports) == 0

print("Visible other users' reports:", len(other_reports))
print("Citizen report isolation: PASSED")
print("ALL CITIZEN RLS CHECKS PASSED.")