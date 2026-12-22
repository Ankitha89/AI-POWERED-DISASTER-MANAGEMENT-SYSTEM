
import time
from datetime import datetime

from hybrid_monitoring.flood_monitoring.combined_monitor import monitor_flood
from hybrid_monitoring.flood_monitoring.locations import MONITORING_LOCATIONS


INTERVAL = 60


def start_monitoring():

    print("MULTIPLE-LOCATION FLOOD MONITORING STARTED")

    cycle = 1

    try:
        while True:

            print("\n" + "=" * 50)
            print("MONITORING CYCLE:", cycle)
            print("TIME:", datetime.now())
            print("=" * 50)

            # Monitor every configured location
            for location in MONITORING_LOCATIONS:

                monitor_flood(
                    latitude=location["latitude"],
                    longitude=location["longitude"],
                    location=location["name"] + ", " + location["state"]
                )

            print("\nALL LOCATIONS MONITORED")

            cycle += 1

            print("Waiting for next monitoring cycle...")

            time.sleep(INTERVAL)

    except KeyboardInterrupt:
        print("\nAutomatic monitoring stopped.")


if __name__ == "__main__":
    start_monitoring()
