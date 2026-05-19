# Masterpiece Matchup - Swipe Vote App

This is a mobile-first web application where users swipe through abstract art masterpieces and cast a "love" (yes) or "pass" (no) vote on each one.

## Architecture Description
- **Frontend**: A modern, mobile-first Single Page Application built with Vanilla JavaScript, HTML5, and CSS3, served via Vite. Uses native Pointer Events to support both mobile touch swiping and desktop mouse drag.
- **Backend**: Built with Python and FastAPI, using SQLite (`votes.db`) as the persistent source of truth. Features separate endpoints for `/items`, `/vote`, `/results`, `/matches`, and `/analytics`.
- **Data Model**: Two main tables. `items` stores the 100 masterpieces and global vote aggregates. `user_votes` tracks individual votes using unique anonymous session IDs to prevent double voting and enable undo functionality.
- **State Management**: Client-side state keeps track of the active view, the currently displayed item, and an anonymous UUID `sessionId` stored in `localStorage`.
- **Real-Time Polling**: The frontend uses a lightweight `setInterval` implementation to poll the backend for aggregate updates every 5 seconds when viewing Leaderboard, Matches, or Analytics tabs.

## Completed Requirements

### Core Requirements
- [x] **Theme**: "Masterpiece Matchup" – A deck of abstract art.
- [x] **100 distinct items**: Automatically seeded to SQLite on backend initialization with Picsum seed visuals.
- [x] **Swipe-card UI**: Implemented robustly with pointer events, tilt gestures, visual color hints (green/red), and smooth animations.
- [x] **Results View**: "Leaderboard" tab (reachable by tab or pull-down gesture) shows aggregate votes. It features a dropdown to filter/sort by Most Loved, Most Passed, Most Divisive, and Least Interacted.
- [x] **Persistent Backend**: A Python FastAPI server securely persisting all votes to SQLite.
- [x] **End-of-deck state**: Displays a celebratory "All Done!" message when the deck is finished.

### Stretch Requirements
- [x] **1. User Identity**: Automatically generates a UUID `sessionId` saved in `localStorage`. Votes are bound to this session, maintaining state across reloads.
- [x] **2. Undo last swipe**: "Undo" button rewinds the local deck state and hits a backend endpoint to retract the previous vote securely.
- [x] **3. Matches View**: Dedicated tab displaying items where the current user voted "yes" AND the global yes-rate is > 50% (`yes_votes > no_votes`).
- [x] **4. Real-time updates**: Interval-based polling pulls down live result data every 5 seconds on relevant views.
- [x] **5. Admin Seed Script**: Added `backend/add_item.py` to allow admins to insert new artworks dynamically from the terminal.
- [x] **6. Basic Analytics**: Added a "Stats" tab calculating Total Swipes, Active Sessions, and Average Decision Time (derived by logging time spent looking at a card before swiping).

## Setup Instructions

### 1. Backend (Python + FastAPI)
We use a Python virtual environment to manage dependencies.
```bash
cd backend

# Clean up previous database (optional)
rm votes.db

# Create and activate virtual environment
python3 -m venv venv
source venv/bin/activate

# Install requirements
pip install -r requirements.txt

# Run the server (this will automatically initialize the database with 100 items)
python server.py
```
The backend will run on `http://localhost:8000`.

### 2. Frontend (Vite)
Open a new terminal window:
```bash
cd frontend

# Install frontend dependencies (if not already installed)
npm install

# Start the dev server
npm run dev
```
The frontend will run on `http://localhost:5173`.

## Known Issues
- Real-time polling occurs every 5 seconds via basic HTTP polling rather than WebSockets, which may lead to slight synchronization delays in high-traffic scenarios.
- The `average_decision_time_ms` is tracked locally using `Date.now()`. If a user tabs away from the page, this metric could be artificially inflated for their current card.
- The Undo feature only rewinds one action backward. It does not support rewinding the entire history.
