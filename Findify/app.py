from flask import Flask, render_template, request, jsonify, send_from_directory
from flask_cors import CORS
import storage
import auth
import matching
import uuid
import datetime
import os
from werkzeug.utils import secure_filename

# --- App Setup (Unchanged) ---
UPLOAD_FOLDER = 'uploads' 
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif', 'webp'}

app = Flask(__name__, template_folder='templates', static_folder='static')
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER
CORS(app)

if not os.path.exists(UPLOAD_FOLDER):
    os.makedirs(UPLOAD_FOLDER)

storage.init_storage()

# --- Gamification Constants (Unchanged) ---
COST_OF_LOSING = 50
REWARD_FOR_FINDING = 75 

def allowed_file(filename):
    return '.' in filename and \
           filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

# --- HTML Routes (Unchanged) ---
@app.route('/')
def index():
    return render_template('index.html')

@app.route('/uploads/<filename>')
def uploaded_file(filename):
    return send_from_directory(app.config['UPLOAD_FOLDER'], filename)

# --- Auth API (Unchanged) ---
@app.route('/api/signup', methods=['POST'])
def api_signup():
    data = request.json
    result = auth.signup(data.get('email'), data.get('password'))
    if result.get('success'):
        return jsonify({'user': result.get('user')})
    else:
        return jsonify({'error': result.get('error')}), 400

@app.route('/api/login', methods=['POST'])
def api_login():
    data = request.json
    result = auth.login(data.get('email'), data.get('password'))
    if result.get('success'):
        return jsonify({'user': result.get('user')})
    else:
        return jsonify({'error': result.get('error')}), 400

# --- Item API (Modified to filter resolved items) ---
@app.route('/api/items/<item_type>', methods=['GET'])
def api_get_items(item_type):
    if item_type not in ('lost', 'found'):
        return jsonify({'error': 'Invalid item type'}), 404
        
    all_items = storage.get_items(item_type)
    
    # --- FILTER: Only show items that are NOT resolved ---
    # This prevents resolved items from showing in the public feed
    active_items = [item for item in all_items if item.get('status') != 'resolved']
    
    return jsonify(active_items)

# --- My Items API (Unchanged - Shows resolved items for history) ---
@app.route('/api/my-items/<user_id>', methods=['GET'])
def api_get_my_items(user_id):
    lost_items = storage.get_items('lost')
    found_items = storage.get_items('found')
    my_lost = [item for item in lost_items if item['reporterId'] == user_id]
    my_found = [item for item in found_items if item['reporterId'] == user_id]
    my_items = my_lost + my_found
    my_items.sort(key=lambda x: x['createdAt'], reverse=True)
    return jsonify(my_items)

# --- Leaderboard API (Unchanged) ---
@app.route('/api/leaderboard', methods=['GET'])
def api_leaderboard():
    users = storage.get_users()
    lost_items = storage.get_items('lost')
    found_items = storage.get_items('found')

    leaderboard_data = []

    max_lost = 0
    max_found = 0
    
    temp_data = []

    for user in users:
        user_id = user['id']
        lost_count = sum(1 for item in lost_items if item['reporterId'] == user_id)
        found_count = sum(1 for item in found_items if item['reporterId'] == user_id)
        
        if lost_count > max_lost: max_lost = lost_count
        if found_count > max_found: max_found = found_count

        temp_data.append({
            'id': user['id'],
            'email': user['email'].split('@')[0], 
            'credits': user.get('credits', 0),
            'tier': user.get('tier', 'Scatterbrain'),
            'lost_count': lost_count,
            'found_count': found_count
        })

    for user in temp_data:
        title = "Civilian" 
        
        if user['credits'] < 100:
            title = "Broke AF 💸"
        elif user['credits'] > 5000:
            title = "The Monopoly Man 🎩"
        
        if user['lost_count'] == max_lost and max_lost > 0:
            title = "Walking Disaster 🌪️"
        if user['found_count'] == max_found and max_found > 0:
            title = "Sherlock Holmes 🕵️‍♂️"
            
        user['funny_title'] = title
        leaderboard_data.append(user)

    leaderboard_data.sort(key=lambda x: x['credits'], reverse=True)

    return jsonify(leaderboard_data)

# --- Report Item API (Unchanged - Keeps notification logic) ---
@app.route('/api/items', methods=['POST'])
def api_report_item():
    
    file = request.files.get('imageFile')
    imageUrl = None
    data = request.form
    item_type = data.get('type')
    reporter_id = data.get('reporterId') 
    updated_user_data = None 

    if file and file.filename != '' and allowed_file(file.filename):
        filename = str(uuid.uuid4()) + "_" + secure_filename(file.filename)
        file_path = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        file.save(file_path)
        imageUrl = filename
    elif file and file.filename != '':
        return jsonify({'error': f"File type not allowed. Allowed: {', '.join(ALLOWED_EXTENSIONS)}"}), 400
    
    if item_type == 'lost':
        current_user = storage.get_user_by_id(reporter_id)
        if current_user.get('credits', 0) < COST_OF_LOSING:
            return jsonify({'error': f"You don't have enough credits to report a lost item! You need {COST_OF_LOSING}."}), 400
        
        updated_user_data = storage.update_user_credits(reporter_id, -COST_OF_LOSING)
    
    new_item = {
        'id': str(uuid.uuid4()),
        'name': data.get('name'),
        'category': data.get('category'),
        'location': data.get('location'),
        'contact': data.get('contact'), 
        'imageUrl': imageUrl,
        'reporterId': reporter_id,
        'createdAt': datetime.datetime.now().isoformat(),
        'status': 'pending', 
        'type': item_type,
        'potential_matches': [] 
    }
    
    opposite_type = 'found' if item_type == 'lost' else 'lost'
    other_items = storage.get_items(opposite_type)
    matches = matching.find_matches(new_item, other_items)
    
    if matches:
        new_item['potential_matches'] = matches
        new_item['status'] = 'match_found' 
        
        storage.add_notification({
            'id': str(uuid.uuid4()),
            'userId': new_item['reporterId'],
            'text': f"We found {len(matches)} potential match(es) for your '{new_item['name']}'!",
            'details': f"Check your 'My Items' page to review them.",
            'read': False,
            'createdAt': datetime.datetime.now().isoformat()
        })

        for match in matches:
            matched_item_full = storage.get_item_by_id(opposite_type, match['item_id'])
            
            if matched_item_full:
                other_user_id = matched_item_full.get('reporterId')

                reverse_match = {
                    'item_id': new_item['id'],
                    'item_name': new_item['name'],
                    'contact': new_item['contact'],
                    'location': new_item['location'],
                    'imageUrl': new_item['imageUrl'],
                    'reporterId': new_item['reporterId'],
                    'percent': match['percent'] 
                }
                
                storage.add_match_to_item(opposite_type, match['item_id'], reverse_match)
                
                if other_user_id:
                    storage.add_notification({
                        'id': str(uuid.uuid4()),
                        'userId': other_user_id,
                        'text': f"Match Found! A new '{new_item['name']}' was reported.",
                        'details': f"It matches your '{matched_item_full['name']}' with {match['percent']}% similarity. Check 'My Items'.",
                        'read': False,
                        'createdAt': datetime.datetime.now().isoformat()
                    })

    storage.add_item(item_type, new_item)
    
    if not updated_user_data:
         updated_user_data = storage.get_user_by_id(reporter_id)
        
    return jsonify({
        'success': True,
        'user': updated_user_data 
    })

# --- Confirm Match API (Unchanged) ---
@app.route('/api/confirm-match', methods=['POST'])
def api_confirm_match():
    data = request.json
    user_id = data.get('userId') 
    my_item_id = data.get('myItemID')
    my_item_type = data.get('myItemType')
    match_item_id = data.get('matchItemID')
    match_item_type = 'found' if my_item_type == 'lost' else 'lost'

    my_item_updated = storage.update_item_status(my_item_type, my_item_id, 'resolved')
    match_item_updated = storage.update_item_status(match_item_type, match_item_id, 'resolved')

    if not my_item_updated and not match_item_updated:
        updated_user_data = storage.get_user_by_id(user_id)
        return jsonify({'success': True, 'user': updated_user_data, 'message': 'Already resolved.'})

    finder_id = None
    if my_item_type == 'found':
        finder_id = user_id
    else:
        found_item = storage.get_item_by_id(match_item_type, match_item_id)
        if found_item:
            finder_id = found_item['reporterId']

    if finder_id:
        storage.update_user_credits(finder_id, REWARD_FOR_FINDING)

    storage.add_notification({
        'id': str(uuid.uuid4()),
        'userId': user_id, 
        'text': "Item Resolved!",
        'details': "You confirmed a match. Your item is now marked as resolved.",
        'read': False,
        'createdAt': datetime.datetime.now().isoformat()
    })
    
    other_user_id = None
    if my_item_type == 'lost':
        other_user_item = storage.get_item_by_id(match_item_type, match_item_id)
        if other_user_item: other_user_id = other_user_item.get('reporterId')
    else: 
        other_user_item = storage.get_item_by_id(match_item_type, match_item_id)
        if other_user_item: other_user_id = other_user_item.get('reporterId')

    if other_user_id and other_user_id != user_id: 
        storage.add_notification({
            'id': str(uuid.uuid4()),
            'userId': other_user_id,
            'text': "Your item was Resolved!",
            'details': "Another user confirmed your item as a match.",
            'read': False,
            'createdAt': datetime.datetime.now().isoformat()
        })

    updated_user_data = storage.get_user_by_id(user_id)
    
    return jsonify({'success': True, 'user': updated_user_data})

# --- Notification API (Unchanged) ---
@app.route('/api/notifications/<user_id>', methods=['GET'])
def api_get_notifications(user_id):
    notifs = storage.get_notifications(user_id)
    return jsonify(notifs)

@app.route('/api/notifications/read', methods=['POST'])
def api_read_notifications():
    data = request.json
    storage.update_notifications(data.get('userId'), read_status=True)
    return jsonify({'success': True})

@app.route('/api/notifications/clear', methods=['POST'])
def api_clear_notifications():
    data = request.json
    storage.clear_notifications(data.get('userId'))
    return jsonify({'success': True})

# --- Run the Server ---
if __name__ == '__main__':
    app.run(debug=True, port=5000)