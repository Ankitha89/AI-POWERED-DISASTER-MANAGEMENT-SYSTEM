
from app import app
from database.supabase_client import get_supabase_client
from getpass import getpass

client = app.test_client()
endpoint = "/api/government/verify"


def test_account(account_type, expected_status):

    print(f"\nTesting {account_type} account")

    email = input("Enter email: ")
    password = getpass("Enter password: ")

    supabase = get_supabase_client()

    auth = supabase.auth.sign_in_with_password({
        "email": email,
        "password": password
    })

    token = auth.session.access_token

    response = client.get(
        endpoint,
        headers={"Authorization": f"Bearer {token}"}
    )

    print("Status:", response.status_code)
    print(response.get_json())

    assert response.status_code == expected_status

    print("Test passed.")


# Test 1: No authentication
print("\nTEST 1: No authentication")

response = client.get(endpoint)

print("Status:", response.status_code)
assert response.status_code == 401


# Test 2: Invalid token
print("\nTEST 2: Invalid token")

response = client.get(
    endpoint,
    headers={"Authorization": "Bearer invalid_token"}
)

print("Status:", response.status_code)
assert response.status_code == 401


# Test 3: Approved Government account
test_account("Approved Government", 200)


# Test 4: Citizen account
test_account("Citizen", 403)


print("\nAll Government authorization tests passed.")
