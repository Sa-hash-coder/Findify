from thefuzz import fuzz # <-- We are still using this library
import storage

# --- MODIFIED: Smart Matching Logic ---
# We will decide a match percentage based on two factors:
# 1. Name Similarity (70% of the score)
# 2. Location Similarity (30% of the score)
NAME_WEIGHT = 0.7
LOCATION_WEIGHT = 0.3
MATCH_THRESHOLD = 60 # We will only show matches above 60%

def get_match_percentage(item1, item2):
    """
    Calculates a "smart" match percentage between two items.
    """
    
    # 1. Must be the same category, or it's a 0% match
    if item1.get('category') != item2.get('category'):
        return 0
        
    # --- THIS IS THE FIX FOR BUG 1 ---
    # We now use fuzz.WRatio (Weighted Ratio).
    # This is much smarter than token_set_ratio and will
    # correctly score "Red walet" vs "Red leather walet" as less than 100.
    
    # 2. Calculate Name Similarity
    name1 = item1.get('name', '')
    name2 = item2.get('name', '')
    name_score = fuzz.WRatio(name1, name2)
    
    # 3. Calculate Location Similarity
    loc1 = item1.get('location', '')
    loc2 = item2.get('location', '')
    location_score = fuzz.WRatio(loc1, loc2)
    
    # 4. Calculate final weighted score
    final_score = (name_score * NAME_WEIGHT) + (location_score * LOCATION_WEIGHT)
    
    return int(final_score) # Return a clean integer (e.g., 85)

def find_matches(new_item, other_items):
    """
    Finds all potential matches for a new item and returns them
    with their percentage score, sorted from best to worst.
    """
    matches = []
    
    for other in other_items:
        # Don't match against user's own items
        if other.get('reporterId') == new_item.get('reporterId'):
            continue
            
        # Don't match with items that are already resolved
        if other.get('status') == 'resolved':
            continue
            
        # Get the percentage score
        percent = get_match_percentage(new_item, other)
        
        # Only include matches above our smart threshold
        if percent >= MATCH_THRESHOLD:
            matches.append({
                'item_id': other['id'],
                'item_name': other['name'],
                # --- ADDED: Extra info for the frontend card ---
                'contact': other.get('contact'), 
                'location': other.get('location'),
                'imageUrl': other.get('imageUrl'),
                # -----------------------------------------------
                'percent': percent
            })
            
    # Sort the list to show the best matches first
    matches.sort(key=lambda x: x['percent'], reverse=True)
    
    return matches