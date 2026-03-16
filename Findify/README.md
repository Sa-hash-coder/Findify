Findify 🔍 - Community Lost & Found Hub

Findify is a smart, community-driven web application designed to reunite people with their missing belongings. It automates the search process using a fuzzy logic matching algorithm and incentivizes community participation through a gamified credit system.

<!-- Tip: Replace the link above with a relative path to a screenshot in your repo, e.g., ./screenshots/home.png -->

🌟 Key Features

🧠 Smart Matching Algorithm

Automated Detection: instantly scans the database when a new item is reported.

Weighted Logic: Uses the thefuzz library to compare items based on Name (70%) and Location (30%).

Thresholding: Automatically filters out weak matches (below 60% similarity).

🎮 Gamification & Economy

Credit System:

-50 Credits to report a lost item (incentivizes care).

+75 Credits reward for finding an item (incentivizes helping).

Tier System: Users earn titles like Scatterbrain, Newbie Navigator, and Findify Legend based on their contribution score.

Leaderboard: A real-time ranking of the top community contributors.

📱 User Experience

Dashboard: Separate views for "My Lost Reports" and "My Found Reports".

Community Feed: A public feed that automatically filters out "Resolved" items to keep the list fresh.

Notifications: Real-time in-app alerts when matches are found or items are resolved.

Privacy: Contact details are only revealed when a user explicitly clicks to view a potential match.

🛠️ Tech Stack

Backend: Python 3, Flask

Database: Custom JSON-based flat-file storage (No SQL setup required for portability).

Matching Engine: thefuzz (Python Levenshtein distance).

Frontend: HTML5, Vanilla JavaScript (SPA Architecture).

Styling: Tailwind CSS (via CDN), Lucide Icons.

Fonts: Plus Jakarta Sans.

🚀 Installation & Setup

Follow these steps to run Findify locally on your machine.

Prerequisites

Python 3.8 or higher installed.

1. Clone the Repository

git clone [https://github.com/your-username/findify.git](https://github.com/your-username/findify.git)
cd findify


2. Create a Virtual Environment (Recommended)

# Windows
python -m venv venv
venv\Scripts\activate

# Mac/Linux
python3 -m venv venv
source venv/bin/activate


3. Install Dependencies

pip install -r requirements.txt


4. Run the Application

python app.py


5. Access the App

Open your web browser and navigate to:
http://127.0.0.1:5000

📂 Project Structure

findify/
├── app.py              # Main Flask application entry point and API routes
├── matching.py         # Smart matching algorithm logic
├── auth.py             # User authentication and tier calculation
├── storage.py          # JSON database handler (CRUD operations)
├── requirements.txt    # Python dependencies
├── static/
│   ├── js/
│   │   └── app.js      # Frontend logic (SPA routing, API calls, DOM manipulation)
│   └── style.css       # Custom animations and specific styles
├── templates/
│   └── index.html      # Main HTML structure
└── uploads/            # Stores user-uploaded images


🤝 Contributing

Contributions are welcome! Please follow these steps:

Fork the repository.

Create a new branch (git checkout -b feature/AmazingFeature).

Commit your changes (git commit -m 'Add some AmazingFeature').

Push to the branch (git push origin feature/AmazingFeature).

Open a Pull Request.

📄 License

Distributed under the MIT License. See LICENSE for more information.
