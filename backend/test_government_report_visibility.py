from getpass import getpass
from database.supabase_client import get_supabase_client
from database.authorization import require_government

supabase = get_supabase_client()

email = input("Government email: ").strip()
password = getpass("Government password: ")

auth = supabase.auth.sign_in_with_password({
    "email": email,
    "password": password
})

client = require_government(auth.session.access_token)

print("Government authentication: PASSED")

reports = client.table("ground_reports").select(
    "id,submitted_by,status"
).execute().data

owners = {report["submitted_by"] for report in reports}

print("Total visible reports:", len(reports))
print("Unique report owners:", len(owners))

assert len(owners) >= 2, "Insufficient test data"

print("Multiple report owners visible: PASSED")
print("GOVERNMENT REPORT VISIBILITY TEST PASSED.")