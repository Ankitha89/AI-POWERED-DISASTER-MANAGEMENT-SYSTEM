
import time

from resource_allocation.equal_allocation import (
    equal_allocate
)

from resource_allocation.severity_allocation import (
    severity_allocate
)

from resource_allocation.optimized_allocation import (
    optimized_allocate
)


# Calculate performance metrics
def calculate_metrics(
    result,
    demands,
    priorities,
    available_resources,
    execution_time
):

    allocation = result["allocation"]

    total_demand = sum(demands.values())

    total_allocated = sum(allocation.values())

    total_shortage = total_demand - total_allocated

    # Resource utilization percentage
    utilization = (
        total_allocated / available_resources * 100
        if available_resources > 0 else 0
    )

    # Overall demand fulfilment
    fulfilment = (
        total_allocated / total_demand * 100
        if total_demand > 0 else 100
    )

    # Calculate individual village coverage
    village_coverage = {}

    for village in demands:

        coverage = (
            allocation[village] / demands[village] * 100
            if demands[village] > 0 else 100
        )

        village_coverage[village] = round(
            coverage, 2
        )

    # Minimum village coverage
    minimum_coverage = min(
        village_coverage.values(),
        default=100
    )

    # Priority-weighted allocation score
    priority_score = sum(
        allocation[village] * priorities[village]
        for village in demands
    )

    return {
        "total_demand": total_demand,
        "total_allocated": total_allocated,
        "total_shortage": total_shortage,
        "resource_utilization_percent":
            round(utilization, 2),
        "demand_fulfilment_percent":
            round(fulfilment, 2),
        "village_coverage": village_coverage,
        "minimum_village_coverage_percent":
            minimum_coverage,
        "priority_weighted_score":
            round(priority_score, 2),
        "execution_time_ms":
            round(execution_time * 1000, 4)
    }


# Compare all three allocation methods
def compare_allocation_methods(
    demands,
    severities,
    priorities,
    available_resources,
    minimum_coverage=0.5
):

    # Validate input
    if not demands:
        return {"error": "No affected villages provided"}

    if type(available_resources) is not int or available_resources < 0:
        return {"error": "Invalid available resources"}

    for village, demand in demands.items():

        if type(demand) is not int or demand < 0:
            return {"error": f"Invalid demand for {village}"}

        if village not in priorities:
            return {"error": f"Missing priority for {village}"}

        if not 0 <= priorities[village] <= 10:
            return {"error": f"Invalid priority for {village}"}

    # Method 1: Equal allocation
    start = time.perf_counter()

    equal_result = equal_allocate(
        demands,
        available_resources
    )

    equal_time = time.perf_counter() - start


    # Method 2: Severity-based allocation
    start = time.perf_counter()

    severity_result = severity_allocate(
        demands,
        severities,
        available_resources
    )

    severity_time = time.perf_counter() - start


    # Method 3: PuLP optimized allocation
    start = time.perf_counter()

    optimized_result = optimized_allocate(
        demands,
        priorities,
        available_resources,
        minimum_coverage
    )

    optimized_time = time.perf_counter() - start


    # Store all results
    methods = {
        "equal": (equal_result, equal_time),
        "severity_based": (
            severity_result, severity_time
        ),
        "optimized": (
            optimized_result, optimized_time
        )
    }

    comparison = {}

    for method, (result, execution_time) in methods.items():

        if "error" in result:
            return {
                "method": method,
                "error": result["error"]
            }

        comparison[method] = {
            "allocation": result["allocation"],
            "unmet_demand": result["unmet_demand"],
            "metrics": calculate_metrics(
                result,
                demands,
                priorities,
                available_resources,
                execution_time
            )
        }

    return {
        "status": "Allocation Comparison Completed",
        "available_resources": available_resources,
        "demands": demands,
        "comparison": comparison
    }
