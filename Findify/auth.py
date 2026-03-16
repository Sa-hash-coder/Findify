import storage
import uuid

# --- NEW: Tier System ---
# We define the tiers and the credits required for them.
TIERS = {
    0: "Scatterbrain",      # 0-400 Credits
    401: "Newbie Navigator",  # 401-700 Credits (Starting Tier)
    701: "Helpful Hand",      # 701-1500 Credits
    1501: "Treasure Hunter",   # 1501-3000 Credits
    3001: "Findify Legend"     # 3001+ Credits
}

STARTING_CREDITS = 500

def get_tier_name(credits):
    """Calculates a user's tier name based on their credits."""
    # Find the highest tier the user qualifies for
    current_tier = TIERS[0] # Default
    for credit_min, tier_name in TIERS.items():
        if credits >= credit_min:
            current_tier = tier_name
        else:
            break # Stop checking once we're past the user's credit level
    return current_tier

# --- MODIFIED: Signup ---
def signup(email, password):
    users = storage.get_users()
    
    # Check if email exists
    for user in users:
        if user['email'] == email:
            return {'success': False, 'error': 'Email already exists.'}
            
    if len(password) < 6:
        return {'success': False, 'error': 'Password must be at least 6 characters.'}

    # Create new user
    new_user = {
        'id': str(uuid.uuid4()),
        'email': email,
        'password': password,
        'credits': STARTING_CREDITS, # <-- THIS IS THE FIX
        'tier': get_tier_name(STARTING_CREDITS) # <-- THIS IS THE FIX
    }
    
    users.append(new_user)
    storage.save_users(users)
    
    return {'success': True, 'user': new_user}

# --- MODIFIED: Login ---
def login(email, password):
    users = storage.get_users()
    
    for user in users:
        if user['email'] == email:
            if user['password'] == password:
                # IMPORTANT: This block adds credits to OLD users
                if 'credits' not in user:
                    user['credits'] = STARTING_CREDITS
                    user['tier'] = get_tier_name(STARTING_CREDITS)
                    storage.save_users(users) # Update the DB
                
                return {'success': True, 'user': user}
            else:
                return {'success': False, 'error': 'Invalid password.'}
                
    return {'success': False, 'error': 'User not found.'}