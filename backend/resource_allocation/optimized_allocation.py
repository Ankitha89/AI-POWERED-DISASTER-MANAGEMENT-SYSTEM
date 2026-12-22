
import math
import pulp


def optimized_allocate(
    demands,
    priorities,
    available_resources,
    minimum_coverage=0.5
):

    # Validate inputs
    if not demands:
        return {"error": "No affected villages provided"}

    if type(available_resources) is not int or available_resources < 0:
        return {"error": "Invalid available resources"}

    if not 0 <= minimum_coverage <= 1:
        return {"error": "Invalid minimum coverage"}

    for village, demand in demands.items():

        if type(demand) is not int or demand < 0:
            return {"error": f"Invalid demand for {village}"}

        if village not in priorities:
            return {"error": f"Missing priority for {village}"}

        if not 0 <= priorities[village] <= 10:
            return {"error": f"Invalid priority for {village}"}

    total_demand = sum(demands.values())

    # Adjust minimum coverage during resource shortages
    if total_demand > 0:
        coverage = min(
            minimum_coverage,
            available_resources / total_demand
        )
    else:
        coverage = 0

    # Create optimization problem
    problem = pulp.LpProblem(
        "Disaster_Resource_Allocation",
        pulp.LpMaximize
    )

    # Decision variables
    allocation = {
        village: pulp.LpVariable(
            f"allocation_{index}",
            lowBound=0,
            upBound=demands[village],
            cat="Integer"
        )
        for index, village in enumerate(demands)
    }

    # Objective function
    problem += pulp.lpSum(
        (priorities[village] + 0.01) * allocation[village]
        for village in demands
    )

    # Available inventory constraint
    problem += (
        pulp.lpSum(allocation.values())
        <= available_resources
    )

    # Minimum resource coverage constraint
    for village in demands:

        minimum_required = math.floor(
            demands[village] * coverage
        )

        problem += (
            allocation[village] >= minimum_required
        )

    # Solve using HiGHS
    problem.solve(pulp.HiGHS(msg=False))

    status = pulp.LpStatus[problem.status]

    if status != "Optimal":
        return {
            "error": "Optimal allocation not found",
            "solver_status": status
        }

    # Extract optimized allocation
    result = {
        village: int(round(allocation[village].varValue))
        for village in demands
    }

    unmet_demand = {
        village: demands[village] - result[village]
        for village in demands
    }

    total_allocated = sum(result.values())

    return {
        "method": "PuLP Optimized Allocation",
        "solver_status": status,
        "allocation": result,
        "unmet_demand": unmet_demand,
        "total_allocated": total_allocated,
        "remaining_resources": (
            available_resources - total_allocated
        ),
        "minimum_coverage_percent": round(coverage * 100, 2)
    }
