
from database.supabase_client import get_authenticated_client


def require_government(access_token):

    supabase = get_authenticated_client(access_token)

    user = supabase.auth.get_user(access_token).user

    if not user:
        raise PermissionError("Invalid user session.")

    response = (
        supabase.table("profiles")
        .select("role, status")
        .eq("id", user.id)
        .execute()
    )

    if not response.data:
        raise PermissionError("User profile not found.")

    profile = response.data[0]

    if (
        profile["role"] != "government"
        or profile["status"] != "approved"
    ):
        raise PermissionError(
            "Approved Government access required."
        )

    return supabase


def require_ground_report_user(access_token):
    client = get_authenticated_client(access_token)

    user = client.auth.get_user(access_token).user

    if not user:
        raise PermissionError("Invalid user session.")

    response = (
        client.table("profiles")
        .select("role, status")
        .eq("id", user.id)
        .execute()
    )

    if not response.data:
        raise PermissionError("User profile not found.")

    profile = response.data[0]

    if (
        profile["status"] != "approved"
        or profile["role"] not in (
            "government",
            "citizen"
        )
    ):
        raise PermissionError(
            "Approved Government or Citizen access required."
        )

    return client, user.id, profile["role"]
