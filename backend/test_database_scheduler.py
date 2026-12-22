from getpass import getpass

from database.scheduler_auth import (
    SchedulerAuthentication,
    SchedulerAuthenticationError
)

from hybrid_monitoring.database_response_scheduler import (
    start_database_scheduler
)


def main():

    email = input("Government email: ")

    password = getpass("Government password: ")

    try:

        auth_manager = SchedulerAuthentication(
            email,
            password
        )

    except SchedulerAuthenticationError as error:

        print(f"Authentication failed: {error}")

        return

    finally:

        del password

    disaster_id = (
        "900d5fb1-3169-4734-9828-b0aed680c621"
    )

    start_database_scheduler(
        auth_manager=auth_manager,
        disaster_id=disaster_id,
        interval_seconds=60
    )


if __name__ == "__main__":

    main()