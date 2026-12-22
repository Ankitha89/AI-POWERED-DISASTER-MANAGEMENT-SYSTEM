
from hybrid_monitoring.flood_monitoring.river_data import get_river_data

# Test location: Dhemaji, Assam
latitude = 27.48
longitude = 94.58

print("FETCHING RIVER DISCHARGE DATA...")

result = get_river_data(latitude, longitude)

if "error" in result:
    print("Error:", result["error"])

else:
    print("\nLOCATION: Dhemaji, Assam")

    print("\nDAILY RIVER DISCHARGE:")

    for date, discharge in zip(
        result["dates"],
        result["river_discharge"]
    ):
        print(date, ":", discharge, "m³/s")
