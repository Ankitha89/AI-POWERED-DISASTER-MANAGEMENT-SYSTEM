from app import app
from getpass import getpass
from database.supabase_client import get_supabase_client


# Government authentication

email = input("Government email: ")
password = getpass("Government password: ")

supabase = get_supabase_client()

session = supabase.auth.sign_in_with_password({
    "email": email,
    "password": password
}).session

headers = {
    "Authorization": f"Bearer {session.access_token}"
}

invalid_headers = {
    "Authorization": "Bearer invalid_token"
}


retired_endpoints = [
    "/api/resources/calculate",
    "/api/allocation/optimize",
    "/api/allocation/reallocate",
    "/api/disaster/response",
    "/api/disaster/live-response"
]


protected_endpoints = [
    "/api/allocation/compare",
    "/api/severity/predict",
    "/api/monitoring/flood"
]


with app.test_client() as client:

    # Test 1: Health API

    print("\nTEST 1: Health API")

    response = client.get("/api/health")

    assert response.status_code == 200

    print("PASSED: Backend is running")


    # Test 2: Retired endpoints

    print("\nTEST 2: Retired endpoints")

    for endpoint in retired_endpoints:

        for auth_headers in [
            {},
            invalid_headers,
            headers
        ]:

            response = client.post(
                endpoint,
                json={},
                headers=auth_headers
            )

            assert response.status_code == 410, (
                endpoint,
                response.status_code
            )

        print(f"PASSED: {endpoint} - 410")


    # Test 3: Missing authentication

    print("\nTEST 3: Missing authentication")

    for endpoint in protected_endpoints:

        response = client.post(
            endpoint,
            json={}
        )

        assert response.status_code == 401

        print(f"PASSED: {endpoint} - 401")


    # Test 4: Invalid authentication

    print("\nTEST 4: Invalid authentication")

    for endpoint in protected_endpoints:

        response = client.post(
            endpoint,
            json={},
            headers=invalid_headers
        )

        assert response.status_code == 401

        print(f"PASSED: {endpoint} - 401")


    # Test 5: Approved Government access

    print("\nTEST 5: Government access")

    for endpoint in protected_endpoints:

        response = client.post(
            endpoint,
            json={},
            headers=headers
        )

        assert response.status_code == 400, (
            endpoint,
            response.status_code,
            response.get_json()
        )

        print(f"PASSED: {endpoint} - Input validation reached")


    # Test 6: Preliminary severity assessment

    print("\nTEST 6: Preliminary severity assessment")

    response = client.post(
        "/api/severity/predict",
        headers=headers,
        json={
            "disaster_type": "Flood",
            "location": "TEST Village",
            "population_affected": 800,
            "injured_people": 60,
            "infrastructure_damage": 8,
            "hazard_intensity": 9
        }
    )

    assert response.status_code == 200, response.get_json()

    result = response.get_json()

    assert result["preliminary_assessment"] is True
    assert result["ground_report_verified"] is False

    print("PASSED: Preliminary severity correctly labelled")


    # Test 7: Allocation comparison simulation

    print("\nTEST 7: Allocation comparison")

    response = client.post(
        "/api/allocation/compare",
        headers=headers,
        json={
            "demands": {
                "Village A": 2400,
                "Village B": 1200
            },
            "severities": {
                "Village A": "Critical",
                "Village B": "Moderate"
            },
            "priorities": {
                "Village A": 8,
                "Village B": 4
            },
            "available_resources": 3000,
            "minimum_coverage": 0.5
        }
    )

    assert response.status_code == 200, response.get_json()

    result = response.get_json()

    assert result["simulation_only"] is True
    assert result["official_allocation"] is False
    assert result["saved_to_database"] is False
    assert result["ground_report_verified"] is False

    print("PASSED: Allocation comparison restricted to simulation")


    # Test 8: Government verification API

    print("\nTEST 8: Government verification")

    response = client.get(
        "/api/government/verify",
        headers=headers
    )

    assert response.status_code == 200

    print("PASSED: Government verification remains functional")


print("\n==========================================")
print("ALL LEGACY API SECURITY TESTS PASSED")
print("==========================================")