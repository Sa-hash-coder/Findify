import json
import os
import auth # Import auth to use the tier calculator

# Define file paths
USERS_DB = 'db_users.json'
LOST_DB = 'db_lost_items.json'
FOUND_DB = 'db_found_items.json'
NOTIFS_DB = 'db_notifications.json'

DB_FILES = [USERS_DB, LOST_DB, FOUND_DB, NOTIFS_DB]

def init_storage():
    for db_file in DB_FILES:
        if not os.path.exists(db_file):
            with open(db_file, 'w') as f:
                json.dump([], f)

def read_data(db_file):
    try:
        with open(db_file, 'r') as f:
            return json.load(f)
    except (IOError, json.JSONDecodeError):
        init_storage() 
        return []

def write_data(db_file, data):
    try:
        with open(db_file, 'w') as f:
            json.dump(data, f, indent=2)
        return True
    except IOError:
        return False

# --- User Functions (Unchanged) ---
def get_users():
    return read_data(USERS_DB)

def save_users(users):
    write_data(USERS_DB, users)

def get_user_by_id(user_id):
    users = get_users()
    for user in users:
        if user['id'] == user_id:
            return user
    return None

def update_user_credits(user_id, amount_to_add):
    users = get_users()
    updated_user = None
    for user in users:
        if user['id'] == user_id:
            user['credits'] = user.get('credits', auth.STARTING_CREDITS) + amount_to_add
            user['tier'] = auth.get_tier_name(user['credits'])
            updated_user = user
            break
            
    if updated_user:
        save_users(users)
        
    return updated_user

# --- Item Functions ---
def get_items(item_type): # 'lost' or 'found'
    db_file = LOST_DB if item_type == 'lost' else FOUND_DB
    return read_data(db_file)

def get_item_by_id(item_type, item_id):
    items = get_items(item_type)
    for item in items:
        if item['id'] == item_id:
            return item
    return None

def add_item(item_type, item):
    db_file = LOST_DB if item_type == 'lost' else FOUND_DB
    items = get_items(item_type)
    if 'status' not in item:
        item['status'] = 'pending'
    items.insert(0, item) 
    write_data(db_file, items)

# --- NEW: Function to add a match to an existing item ---
def add_match_to_item(item_type, item_id, match_data):
    db_file = LOST_DB if item_type == 'lost' else FOUND_DB
    items = read_data(db_file)
    updated = False
    
    for item in items:
        if item['id'] == item_id:
            if 'potential_matches' not in item:
                item['potential_matches'] = []
            
            # Avoid duplicates
            exists = False
            for m in item['potential_matches']:
                if m['item_id'] == match_data['item_id']:
                    exists = True
                    break
            
            if not exists:
                item['potential_matches'].append(match_data)
                # Also update status if it was pending
                if item.get('status') != 'resolved':
                    item['status'] = 'match_found'
                updated = True
            break
            
    if updated:
        write_data(db_file, items)
    return updated

def update_item_status(item_type, item_id, status):
    db_file = LOST_DB if item_type == 'lost' else FOUND_DB
    items = get_items(item_type)
    
    item_found = False
    for item in items:
        if item['id'] == item_id:
            # Only update if not already resolved
            if item.get('status') != 'resolved': 
                item['status'] = status
                item_found = True
            break
            
    if item_found:
        write_data(db_file, items)
    return item_found 

# --- Notification Functions (Unchanged) ---
def get_notifications(user_id):
    all_notifs = read_data(NOTIFS_DB)
    user_notifs = [n for n in all_notifs if n['userId'] == user_id]
    user_notifs.sort(key=lambda x: x['createdAt'], reverse=True)
    return user_notifs

def add_notification(notification):
    all_notifs = read_data(NOTIFS_DB)
    all_notifs.append(notification)
    write_data(NOTIFS_DB, all_notifs)

def update_notifications(user_id, read_status=True):
    all_notifs = read_data(NOTIFS_DB)
    for n in all_notifs:
        if n['userId'] == user_id:
            n['read'] = read_status
    write_data(NOTIFS_DB, all_notifs)
    
def clear_notifications(user_id):
    all_notifs = read_data(NOTIFS_DB)
    remaining = [n for n in all_notifs if n['userId'] != user_id]
    write_data(NOTIFS_DB, remaining)