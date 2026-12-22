from getpass import getpass

import requests

from database.supabase_client import get_supabase_client


BASE_URL = "http://127.0.0.1:5001/api/ml"

ENDPOINTS = [
    ("GET", "/status"),
    ("GET", "/metadata"),
    ("GET", "/performance"),
    ("GET", "/options"),
    ("POST", "/predict"),
]

PAYLOAD = {
    "disaster_type": "Flood",
    "country": "India",
    "affected_population": 100000,
    "month": 7,
}

ACCOUNTS = [
    ("Approved Government", "government", "approved", 200),
    ("Approved Citizen", "citizen", "approved", 403),
    ("Pending Government Applicant", "volunteer", "pending", 403),
]


def test_account(label, role, status, expected):

    print(f"\n{'=' * 55}")
    print(f"TEST ACCOUNT: {label}")
    print(f"Expected HTTP status: {expected}")
    print("=" * 55)

    email = input("Enter account email: ").strip()
    password = getpass("Enter account password: ")

    client = get_supabase_client()

    passed = 0

    try:
        auth = client.auth.sign_in_with_password({
            "email": email,
            "password": password,
        })

        if not auth.session or not auth.user:
            print("FAIL: Authentication unsuccessful.")
            return 0

        token = auth.session.access_token

        client.postgrest.auth(token)

        profile = (
            client.table("profiles")
            .select("role,status,requested_role")
            .eq("id", auth.user.id)
            .single()
            .execute()
            .data
        )

        print("Actual role:", profile["role"])
        print("Actual status:", profile["status"])

        if (
            profile["role"] != role
            or profile["status"] != status
            or (
                status == "pending"
                and profile["requested_role"] != "government"
            )
        ):
            print("FAIL: Incorrect account category.")
            return 0

        print("PASS: Account category verified.")

        headers = {
            "Authorization": f"Bearer {token}"
        }

        for method, endpoint in ENDPOINTS:

            try:
                response = requests.request(
                    method,
                    BASE_URL + endpoint,
                    headers=headers,
                    json=PAYLOAD if method == "POST" else None,
                    timeout=30,
                )

                success = response.status_code == expected

                if success and expected == 200:
                    success = (
                        response.json().get("status")
                        == "success"
                    )

                passed += int(success)

                print(
                    f"{'PASS' if success else 'FAIL'}: "
                    f"{method} {endpoint} "
                    f"-> HTTP {response.status_code}"
                )

            except Exception:
                print(f"FAIL: {method} {endpoint} request failed.")

        print(f"ACCOUNT RESULT: {passed}/5 passed")

        return passed

    except Exception:
        print("FAIL: Authentication or profile verification failed.")
        return 0

    finally:
        try:
            client.auth.sign_out({"scope": "local"})
        except Exception:
            print("NOTICE: Test session cleanup could not be confirmed.")


if __name__ == "__main__":

    total_passed = 0

    for account in ACCOUNTS:
        total_passed += test_account(*account)

    print("\n" + "=" * 55)
    print(f"FINAL RESULT: {total_passed}/15 passed")
    print("=" * 55)