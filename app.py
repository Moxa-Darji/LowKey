"""
Lowkey Enterprise Security Agent
Unified Web & File Auditing Console

This script boots the modular Flask server, starting the background
watchdog directory watcher, initializing the SQLite database, and exposing the
security, compliance, and red-team API endpoints to the React frontend.
"""

import os
import sys

# Ensure backend folder is in path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from backend.app import start_server

if __name__ == "__main__":
    # Always run the backend server on port 5000 so the Vite proxy (on port 3000) can communicate with it
    start_server(5000)
