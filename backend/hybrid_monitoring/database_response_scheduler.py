import time
import json

from datetime import datetime, timezone

from database.scheduler_auth import (
    SchedulerAuthenticationError
)

from hybrid_monitoring.database_monitoring_cycle import (
    run_database_monitoring_cycle
)


def start_database_scheduler(
    auth_manager,
    disaster_id,
    interval_seconds=60
):

    if (
        type(interval_seconds) is not int
        or interval_seconds <= 0
    ):

        raise ValueError(
            "Invalid monitoring interval"
        )

    cycle = 1

    print(
        "Database-driven monitoring scheduler started."
    )

    print("Automatic session renewal enabled.")
    print("Automatic resource allocation disabled.")

    try:

        while True:

            print("\n" + "=" * 50)
            print(f"Monitoring Cycle: {cycle}")
            print(datetime.now(timezone.utc).isoformat())
            print("=" * 50)

            # 1. Validate and renew authentication

            try:

                client = auth_manager.get_client()

                print(
                    "Government authorization verified."
                )

            except SchedulerAuthenticationError as error:

                print(
                    f"Authentication failure: {error}"
                )

                print(
                    "Scheduler stopped for security reasons."
                )

                return

            # 2. Execute monitoring cycle

            try:

                result = run_database_monitoring_cycle(
                    client,
                    disaster_id
                )

                print(json.dumps(result, indent=4))

                print(
                    "\nCycle status:",
                    result["status"]
                )

            except Exception as error:

                print(
                    "Monitoring cycle failed:",
                    type(error).__name__
                )

            # 3. Wait for next monitoring cycle

            print(
                f"\nWaiting {interval_seconds} seconds "
                "for the next cycle..."
            )

            cycle += 1

            time.sleep(interval_seconds)

    except KeyboardInterrupt:

        print(
            "\nDatabase monitoring scheduler stopped."
        )