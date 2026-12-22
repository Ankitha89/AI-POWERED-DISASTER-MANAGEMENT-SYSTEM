
def severity_allocate(demands, severities, available_resources):

    # Define severity priorities
    priority = {
        "Critical": 4,
        "High": 3,
        "Moderate": 2,
        "Low": 1
    }

    # Validate inputs
    if available_resources < 0:
        return {"error": "Available resources cannot be negative"}

    if not demands:
        return {"error": "No affected villages provided"}

    if any(demand < 0 for demand in demands.values()):
        return {"error": "Resource demand cannot be negative"}

    for village in demands:

        if village not in severities:
            return {"error": f"Missing severity for {village}"}

        if severities[village] not in priority:
            return {"error": f"Invalid severity for {village}"}

    # Sort villages by severity
    sorted_villages = sorted(
        demands,
        key=lambda village: priority[severities[village]],
        reverse=True
    )

    # Initialize allocation
    allocation = {village: 0 for village in demands}

    remaining = available_resources

    # Allocate resources based on priority
    for village in sorted_villages:

        allocated = min(demands[village], remaining)

        allocation[village] = allocated

        remaining -= allocated

        if remaining == 0:
            break

    # Calculate unmet demand
    unmet_demand = {
        village: demands[village] - allocation[village]
        for village in demands
    }

    return {
        "method": "Severity-Based Allocation",
        "allocation": allocation,
        "unmet_demand": unmet_demand,
        "total_allocated": sum(allocation.values()),
        "remaining_resources": remaining
    }
