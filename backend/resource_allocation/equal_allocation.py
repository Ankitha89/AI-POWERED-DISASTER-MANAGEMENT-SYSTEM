
def equal_allocate(demands, available_resources):

    # Validate input
    if available_resources < 0:
        return {"error": "Available resources cannot be negative"}

    if not demands:
        return {"error": "No affected villages provided"}

    if any(demand < 0 for demand in demands.values()):
        return {"error": "Resource demand cannot be negative"}

    # Initialize allocation
    allocation = {village: 0 for village in demands}

    remaining = available_resources

    # Distribute resources equally
    while remaining > 0:

        eligible = [
            village for village in demands
            if allocation[village] < demands[village]
        ]

        if not eligible:
            break

        for village in eligible:

            if remaining == 0:
                break

            allocation[village] += 1
            remaining -= 1

    # Calculate unmet demand
    unmet_demand = {
        village: demands[village] - allocation[village]
        for village in demands
    }

    return {
        "method": "Equal Allocation",
        "allocation": allocation,
        "unmet_demand": unmet_demand,
        "total_allocated": sum(allocation.values()),
        "remaining_resources": remaining
    }
