
from pprint import pprint

from hybrid_monitoring.hybrid_engine import combine_monitoring_data
from hybrid_monitoring.hybrid_severity import predict_hybrid_severity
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

combined1 = combine_monitoring_data(automatic_data)

result1 = predict_hybrid_severity(combined1)

pprint(result1)


# TEST 2: With ground report
print("\nTEST 2: HYBRID SEVERITY ASSESSMENT")

manual_report = submit_disaster_report(
    disaster_type="Flood",
    location="Dhemaji, Assam",
    population_affected=800,
    injured_people=45,
    infrastructure_damage=7,
    hazard_intensity=8
)

combined2 = combine_monitoring_data(
    automatic_data,
    manual_report
)

result2 = predict_hybrid_severity(combined2)

pprint(result2)
