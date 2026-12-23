from getpass import getpass
from uuid import uuid4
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

# Use a nonexistent report to avoid changing existing records
url = f"/api/ground-reports/{uuid4()}/verify"

for decision in ["approved", "rejected"]:
    response = api.post(
        url,
        json={
            "decision": decision,
            "notes": "Authorization security test"
        },
        headers=headers
    )

    print(decision, "HTTP status:", response.status_code)

    assert response.status_code == 403, response.get_json()

    print(decision, "restriction: PASSED")

print("ALL CITIZEN VERIFICATION SECURITY TESTS PASSED.")