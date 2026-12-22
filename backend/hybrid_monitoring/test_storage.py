
from hybrid_monitoring.report_handler import submit_disaster_report
from hybrid_monitoring.csv_storage import save_report, get_all_reports

# Create a disaster report
report = submit_disaster_report(
    disaster_type="Flood",
    location="Village C",
    population_affected=600,
    injured_people=30,
    infrastructure_damage=8,
    hazard_intensity=7
)

# Save the report
if "error" not in report:
    result = save_report(report)
    print(result)

# Retrieve all saved reports
print("\nALL SAVED DISASTER REPORTS:")
reports = get_all_reports()

for item in reports:
    print(item)

print("\nDUPLICATE REPORT TEST")

duplicate_result = save_report(report)

print(duplicate_result)
