
from pprint import pprint

from hybrid_monitoring.disaster_response import process_disaster_response
from hybrid_monitoring.report_handler import submit_disaster_report
from hybrid_monitoring.flood_monitoring.combined_monitor import monitor_flood


# Fetch automatic monitoring data
automatic_data = monitor_flood(
    latitude=27.48,
    longitude=94.58,
    location="Dhemaji, Assam"
)


# TEST 1: Without ground report
print("\nTEST 1: AUTOMATIC MONITORING ONLY")

result1 = process_disaster_response(
    automatic_data=automatic_data
)

pprint(result1)


# Create a simulated citizen report
manual_report = submit_disaster_report(
    disaster_type="Flood",
    location="Dhemaji, Assam",
    population_affected=800,
    injured_people=45,
    infrastructure_damage=7,
    hazard_intensity=8
)


# TEST 2: Hybrid monitoring with one-day relief
print("\nTEST 2: ONE DAY DISASTER RESPONSE")

result2 = process_disaster_response(
    automatic_data=automatic_data,
    manual_report=manual_report,
    days=1
)

pprint(result2)


# TEST 3: Hybrid monitoring with three-day relief
print("\nTEST 3: THREE DAY DISASTER RESPONSE")

result3 = process_disaster_response(
    automatic_data=automatic_data,
    manual_report=manual_report,
    days=3
)

pprint(result3)
