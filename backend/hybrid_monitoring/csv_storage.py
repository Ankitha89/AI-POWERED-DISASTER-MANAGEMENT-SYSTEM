
import csv
import os

# CSV file location
FILE_PATH = "hybrid_monitoring/disaster_reports.csv"

    
def save_report(report):

    existing_reports = get_all_reports()

    # Check whether the same report already exists
    for existing in existing_reports:

        if all(
            str(existing[key]) == str(report[key])
            for key in report
        ):
            return "Duplicate report detected! Report not saved."

    file_exists = os.path.isfile(FILE_PATH)

    with open(FILE_PATH, "a", newline="") as file:

        writer = csv.DictWriter(
            file,
            fieldnames=[
                "disaster_type",
                "location",
                "population_affected",
                "injured_people",
                "infrastructure_damage",
                "hazard_intensity"
            ]
        )

        if not file_exists:
            writer.writeheader()

        writer.writerow(report)

    return "Report saved successfully"



def get_all_reports():

    if not os.path.isfile(FILE_PATH):
        return []

    with open(FILE_PATH, "r", newline="") as file:

        reader = csv.DictReader(file)

        return list(reader)
