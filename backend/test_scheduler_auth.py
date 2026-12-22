from getpass import getpass
from unittest.mock import MagicMock, patch

from database.scheduler_auth import (
    SchedulerAuthentication,
    SchedulerAuthenticationError
)

from hybrid_monitoring.database_response_scheduler import (
    start_database_scheduler
)


# 1. Government authentication

email = input("Government email: ")
password = getpass("Government password: ")

try:

    auth_manager = SchedulerAuthentication(
        email,
        password
    )

finally:

    del password

print("\nPASS: Scheduler authentication")


# 2. Verify authenticated database access

client = auth_manager.get_client()

assert client.rpc(
    "is_approved_government"
).execute().data is True

print("PASS: Government authorization")


# 3. Test actual session renewal

original_user_id = auth_manager.user_id

auth_manager.refresh_session()

assert auth_manager.session is not None

assert auth_manager.session.access_token

assert auth_manager.session.refresh_token

assert str(
    auth_manager.session.user.id
) == original_user_id

print("PASS: Session renewed successfully")
print("PASS: Government identity preserved")


# 4. Verify database access after renewal

renewed_client = auth_manager.get_client()

assert renewed_client.rpc(
    "is_approved_government"
).execute().data is True

print("PASS: Database access after renewal")


# 5. Simulate approaching token expiry

with patch(
    "database.scheduler_auth.time.time",
    return_value=auth_manager.session.expires_at - 60
), patch.object(
    auth_manager,
    "refresh_session",
    wraps=auth_manager.refresh_session
) as refresh:

    auth_manager.get_client()

    refresh.assert_called_once()

print("PASS: Automatic renewal triggered")


# 6. Simulate session renewal failure

with patch.object(
    auth_manager.auth_client.auth,
    "refresh_session",
    side_effect=RuntimeError("Simulated failure")
):

    try:

        auth_manager.refresh_session()

    except SchedulerAuthenticationError:

        print("PASS: Session renewal failure handled")

    else:

        raise AssertionError(
            "Session renewal failure was not handled"
        )


# 7. Simulate revoked Government authorization

unauthorized_client = MagicMock()

unauthorized_client.rpc.return_value.execute.return_value.data = False

with patch(
    "database.scheduler_auth.get_authenticated_client",
    return_value=unauthorized_client
):

    try:

        auth_manager.get_client()

    except SchedulerAuthenticationError:

        print("PASS: Revoked authorization blocked")

    else:

        raise AssertionError(
            "Unauthorized Government access accepted"
        )


# 8. Verify scheduler stops on authentication failure

failed_auth_manager = MagicMock()

failed_auth_manager.get_client.side_effect = (
    SchedulerAuthenticationError(
        "Simulated authentication failure"
    )
)

with patch(
    "hybrid_monitoring.database_response_scheduler."
    "run_database_monitoring_cycle"
) as monitoring, patch(
    "hybrid_monitoring.database_response_scheduler.time.sleep"
) as sleep:

    start_database_scheduler(
        auth_manager=failed_auth_manager,
        disaster_id="test-disaster",
        interval_seconds=60
    )

    monitoring.assert_not_called()

    sleep.assert_not_called()

print("PASS: Scheduler stopped safely")
print("PASS: Unauthorized monitoring prevented")


print("\n==========================================")
print("SCHEDULER AUTHENTICATION TEST PASSED")
print("==========================================")