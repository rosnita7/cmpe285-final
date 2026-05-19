# Masterpiece Matchup - Swipe Vote App

This is a mobile-first web application where users swipe through abstract art masterpieces and cast a "love" (yes) or "pass" (no) vote on each one. 

## Features
- **Theme**: "Masterpiece Matchup" – 100 uniquely generated abstract art images.
- **Frontend**: Built with Vanilla JS, HTML, and CSS (Vite for dev server). Modern, beautiful, responsive glassmorphism UI with smooth swipe gestures and animations.
- **Backend**: Built with Python and FastAPI. It uses a SQLite database (`votes.db`) as the source of truth for persisting all votes.
- **Results View**: A dedicated leaderboard tab (accessible via button or pull-down gesture) to view aggregate "Loves" and "Passes" across all users, sorted by most votes.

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

Enjoy Swiping!
