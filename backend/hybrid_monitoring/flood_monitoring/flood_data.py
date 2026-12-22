import ssl
import certifi
import json
from urllib.request import urlopen
from urllib.parse import urlencode


def get_rainfall_data(latitude, longitude):

    # Open-Meteo API endpoint
    url = "https://api.open-meteo.com/v1/forecast"

    # Request rainfall information
    parameters = {
        "latitude": latitude,
        "longitude": longitude,
        "current": "precipitation,rain,showers",
        "hourly": "precipitation,precipitation_probability",
        "forecast_hours": 24,
        "timezone": "auto"
    }

    # Prepare API request
    api_url = url + "?" + urlencode(parameters)

    try:
        with urlopen(
    api_url,
    timeout=20,
    context=ssl.create_default_context(cafile=certifi.where())
) as response:
            data = json.loads(response.read().decode("utf-8"))

        return {
            "location": {
                "latitude": data["latitude"],
                "longitude": data["longitude"]
            },
            "current_rainfall": data["current"]["rain"],
            "current_precipitation": data["current"]["precipitation"],
            "hourly_rainfall": data["hourly"]["precipitation"],
            "rainfall_probability": data["hourly"]["precipitation_probability"],
            "hourly_time": data["hourly"]["time"]
        }

    except Exception as error:
        return {"error": str(error)}
