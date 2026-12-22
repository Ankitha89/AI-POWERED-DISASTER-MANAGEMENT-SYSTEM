
from hybrid_monitoring.flood_monitoring.flood_data import get_rainfall_data
from hybrid_monitoring.flood_monitoring.flood_risk import assess_rainfall_risk

# Dhemaji, Assam
latitude = 27.48
longitude = 94.58

# Fetch live weather forecast
weather = get_rainfall_data(latitude, longitude)

if "error" in weather:
    print("Weather API Error:", weather["error"])

else:
    # Calculate total forecast rainfall for the next 24 hours
    rainfall_24h = sum(weather["hourly_rainfall"])

    # Assess rainfall risk
    result = assess_rainfall_risk(rainfall_24h)

    print("LOCATION: Dhemaji, Assam")
    print("FORECAST RAINFALL (NEXT 24 HOURS):", round(rainfall_24h, 2), "mm")

    print("\nRAINFALL RISK ASSESSMENT:")
    print(result)
