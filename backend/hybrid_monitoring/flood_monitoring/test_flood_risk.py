
from hybrid_monitoring.flood_monitoring.flood_risk import assess_rainfall_risk

# Simulated rainfall values for testing
rainfall_values = [5, 35, 80, 140]

for rainfall in rainfall_values:

    result = assess_rainfall_risk(rainfall)

    print(result)
