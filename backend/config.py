import os
import logging
import sys

class AppConfig:
    APP_NAME = "Lowkey"
    DB_PATH = os.path.join(os.getcwd(), "lowkey.db")
    
    # We will watch a Watch_Folder in the current directory by default for simplicity,
    # or inside the user's home directory. Let's make it inside the current working directory
    # so it's easily accessible and testable within the project folder!
    WATCH_FOLDER = os.path.join(os.getcwd(), "Watch_Folder")
    QUARANTINE_FOLDER = os.path.join(os.getcwd(), "quarantine")
    REPORTS_FOLDER = os.path.join(os.getcwd(), "reports")
    
    # Modern Gemini Model default
    GEMINI_MODEL = "gemini-2.0-flash"
    DEFAULT_DEPARTMENT = "Engineering"
    
    # Administrative Alert email notifications
    ADMIN_ALERT_EMAIL = os.environ.get("ADMIN_ALERT_EMAIL", "admin-security@lowkey.security")
    SMTP_HOST = os.environ.get("SMTP_HOST", "smtp.gmail.com")
    SMTP_PORT = int(os.environ.get("SMTP_PORT", "587"))
    SMTP_USER = os.environ.get("SMTP_USER", "")
    SMTP_PASSWORD = os.environ.get("SMTP_PASSWORD", "")

def setup_logging():
    os.makedirs(os.path.dirname(AppConfig.DB_PATH) or ".", exist_ok=True)
    os.makedirs(AppConfig.WATCH_FOLDER, exist_ok=True)
    os.makedirs(AppConfig.QUARANTINE_FOLDER, exist_ok=True)
    os.makedirs(AppConfig.REPORTS_FOLDER, exist_ok=True)
    
    # Reconfigure stdout to UTF-8 to prevent UnicodeEncodeError on Windows (cp1252 default)
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s [%(levelname)s] %(message)s",
        handlers=[
            logging.FileHandler("lowkey_security.log", encoding="utf-8"),
            logging.StreamHandler(sys.stdout)
        ]
    )
    logging.info("Configuration initialized. Logstream active.")
