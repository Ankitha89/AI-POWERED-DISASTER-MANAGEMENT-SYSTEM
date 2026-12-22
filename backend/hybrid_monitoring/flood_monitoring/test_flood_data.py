
from hybrid_monitoring.flood_monitoring.flood_data import get_rainfall_data

# Test location: Ballari, Karnataka
latitude = 27.48
longitude = 94.58

print("FETCHING FLOOD-RELATED WEATHER DATA...")

result = get_rainfall_data(latitude, longitude)

if "error" in result:
    print("Error:", result["error"])

else:
    print("\nLOCATION:")
    print(result["location"])

    print("\nCURRENT RAINFALL (mm):")
    print(result["current_rainfall"])

    print("\nCURRENT PRECIPITATION (mm):")
    print(result["current_precipitation"])

    print("\nNEXT 24 HOURS RAINFALL (mm):")
    for time, rainfall in zip(
        result["hourly_time"],
        result["hourly_rainfall"]
    ):
        print(time, ":", rainfall, "mm")

    print("\nRAINFALL PROBABILITY (%):")
    for time, probability in zip(
        result["hourly_time"],
        result["rainfall_probability"]
    ):
        print(time, ":", probability, "%")
