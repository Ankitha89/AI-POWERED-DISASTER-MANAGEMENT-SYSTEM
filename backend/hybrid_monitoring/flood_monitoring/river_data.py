
import json
import ssl
import certifi

from urllib.request import urlopen
from urllib.parse import urlencode


def get_river_data(latitude, longitude):

    url = "https://flood-api.open-meteo.com/v1/flood"

    parameters = {
        "latitude": latitude,
        "longitude": longitude,
        "daily": "river_discharge",
        "past_days": 7,
        "forecast_days": 7
    }

    api_url = url + "?" + urlencode(parameters)

    context = ssl.create_default_context(
        cafile=certifi.where()
    )

    try:
        with urlopen(
            api_url, context=context, timeout=20
        ) as response:

            data = json.loads(
                response.read().decode("utf-8")
            )

        return {
            "latitude": data["latitude"],
            "longitude": data["longitude"],
            "dates": data["daily"]["time"],
            "river_discharge": data["daily"]["river_discharge"]
        }

    except Exception as error:
        return {"error": str(error)}
