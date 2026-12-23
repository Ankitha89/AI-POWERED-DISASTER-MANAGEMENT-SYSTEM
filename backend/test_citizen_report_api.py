from getpass import getpass
from app import app
from database.supabase_client import get_supabase_client

supabase = get_supabase_client()

auth = supabase.auth.sign_in_with_password({
    "email": "citizen-test@example.com",
    "password": getpass("Citizen password: ")
})

headers = {
    "Authorization": f"Bearer {auth.session.access_token}"
}

api = app.test_client()

response = api.get(
    "/api/citizen/report-options",
    headers=headers
)

print("HTTP status:", response.status_code)

assert response.status_code == 200, response.get_json()

print("Citizen report options: PASSED")

response = api.get("/api/citizen/report-options")

assert response.status_code == 401

print("Unauthenticated access restriction: PASSED")
print("ALL CITIZEN REPORT OPTIONS TESTS PASSED.")