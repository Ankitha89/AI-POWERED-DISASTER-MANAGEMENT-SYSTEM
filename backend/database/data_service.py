def get_disasters(supabase):
    response = supabase.table("disasters").select("*").execute()
    return response.data


def get_affected_villages(supabase):
    response = supabase.table("affected_villages").select("*").execute()
    return response.data


def get_relief_centres(supabase):
    response = supabase.table("relief_centres").select("*").execute()
    return response.data


def get_inventory(supabase):
    response = supabase.table("inventory").select("*").execute()
    return response.data


def get_roads(supabase):
    response = supabase.table("roads").select("*").execute()
    return response.data

def get_all_data(supabase):
    return {
        "disasters": get_disasters(supabase),
        "affected_villages": get_affected_villages(supabase),
        "relief_centres": get_relief_centres(supabase),
        "roads": get_roads(supabase),
        "inventory": get_inventory(supabase)
    }
