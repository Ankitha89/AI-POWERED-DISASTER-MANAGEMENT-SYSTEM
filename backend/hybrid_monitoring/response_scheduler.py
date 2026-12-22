
import time
import json

from datetime import datetime, timezone

from hybrid_monitoring.live_response import (
    process_live_response
)


def start_response_scheduler(
    locations,
    ground_reports,
    inventory,
    interval_seconds=60
):

    cycle = 1

    print("Automatic disaster response scheduler started.")

    try:

        while True:

            print("\n" + "=" * 50)
            print(f"Monitoring Cycle: {cycle}")
            print(datetime.now(timezone.utc).isoformat())
            print("=" * 50)

            try:

                result = process_live_response(
                    locations=locations,
                    ground_reports=ground_reports,
                    inventory=inventory,
                    days=1,
                    minimum_coverage=0.5
                )

                print(json.dumps(result, indent=4))

            except Exception as error:

                print(f"Monitoring cycle failed: {error}")

            print("\nMonitoring cycle completed.")

            print(
                f"Waiting {interval_seconds} seconds "
                "for the next cycle..."
            )

            cycle += 1

            time.sleep(interval_seconds)

    except KeyboardInterrupt:

        print("\nResponse scheduler stopped.")
