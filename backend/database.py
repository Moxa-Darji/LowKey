import sqlite3
import logging
from datetime import datetime
from backend.config import AppConfig

class DatabaseManager:
    @staticmethod
    def initialize():
        conn = sqlite3.connect(AppConfig.DB_PATH)
        cursor = conn.cursor()
        
        # 1. users table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                organization_name TEXT NOT NULL,
                admin_name TEXT NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                created_at TEXT NOT NULL,
                alert_email TEXT NOT NULL,
                default_department TEXT NOT NULL
            )
        """)
        
        # 2. devices table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS devices (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                device_token TEXT UNIQUE NOT NULL,
                hostname TEXT NOT NULL,
                department TEXT NOT NULL,
                watch_path TEXT NOT NULL,
                status TEXT NOT NULL,
                registered_at TEXT NOT NULL,
                last_seen_at TEXT NOT NULL,
                setup_completed INTEGER NOT NULL DEFAULT 0
            )
        """)
        
        # Safe migration if table exists without column
        try:
            cursor.execute("ALTER TABLE devices ADD COLUMN setup_completed INTEGER NOT NULL DEFAULT 0")
            conn.commit()
        except Exception:
            pass
        
        # 3. incidents table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS incidents (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                incident_uuid TEXT UNIQUE NOT NULL,
                timestamp TEXT NOT NULL,
                device_token TEXT NOT NULL,
                department TEXT NOT NULL,
                file_path TEXT NOT NULL,
                file_name TEXT NOT NULL,
                file_type TEXT NOT NULL,
                severity TEXT NOT NULL,
                finding_type TEXT NOT NULL,
                summary TEXT NOT NULL,
                confidence TEXT NOT NULL,
                action_recommended TEXT NOT NULL,
                raw_result_json TEXT NOT NULL,
                status TEXT NOT NULL,
                correlated_signature TEXT NOT NULL,
                locked_state INTEGER NOT NULL DEFAULT 0
            )
        """)
        
        # 4. alerts table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS alerts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                incident_id INTEGER,
                sent_to TEXT NOT NULL,
                sent_at TEXT NOT NULL,
                alert_type TEXT NOT NULL,
                delivery_status TEXT NOT NULL
            )
        """)
        
        # 5. red_team_runs table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS red_team_runs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                timestamp TEXT NOT NULL,
                source_text TEXT NOT NULL,
                leetspeak_output TEXT NOT NULL,
                multilingual_output TEXT NOT NULL,
                base64_output TEXT NOT NULL,
                notes TEXT NOT NULL
            )
        """)
        
        # 6. reports table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS reports (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                report_name TEXT NOT NULL,
                report_path TEXT NOT NULL,
                generated_at TEXT NOT NULL,
                report_month TEXT NOT NULL,
                report_year TEXT NOT NULL
            )
        """)
        
        # 7. departments table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS departments (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT UNIQUE NOT NULL,
                created_at TEXT NOT NULL,
                description TEXT
            )
        """)
        
        # 8. locked_events table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS locked_events (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                incident_id INTEGER,
                device_token TEXT NOT NULL,
                lock_started_at TEXT NOT NULL,
                lock_status TEXT NOT NULL,
                notes TEXT
            )
        """)
        
        # 9. threat_keywords table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS threat_keywords (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                keyword TEXT UNIQUE NOT NULL,
                severity TEXT NOT NULL DEFAULT 'High',
                created_at TEXT NOT NULL
            )
        """)

        # 10. watchdog_audit_logs table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS watchdog_audit_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                timestamp TEXT NOT NULL,
                file_name TEXT NOT NULL,
                action TEXT NOT NULL,
                details TEXT
            )
        """)

        # 11. triage_actions table
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS triage_actions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                incident_id INTEGER,
                action_type TEXT NOT NULL,
                status TEXT NOT NULL,
                triggered_at TEXT NOT NULL
            )
        """)
        
        # Seed departments if empty
        cursor.execute("SELECT COUNT(*) FROM departments")
        if cursor.fetchone()[0] == 0:
            departments = [
                ("Engineering", "Core development and engineering systems"),
                ("Finance", "Accounting and payment systems"),
                ("HR", "Human resources and personnel tracking"),
                ("Operations", "DevOps and cloud configuration infrastructure"),
                ("Legal", "Contracts and regulatory guidelines"),
                ("Security", "SecOps triage and red teaming operations")
            ]
            for dept, desc in departments:
                cursor.execute(
                    "INSERT INTO departments (name, created_at, description) VALUES (?, ?, ?)",
                    (dept, datetime.now().strftime("%Y-%m-%d %H:%M:%S"), desc)
                )

        # Seed default threat keywords if empty
        cursor.execute("SELECT COUNT(*) FROM threat_keywords")
        if cursor.fetchone()[0] == 0:
            default_keywords = [
                ("api_key", "High"),
                ("aws_secret", "Critical"),
                ("private_key", "Critical"),
                ("confidential", "Medium"),
                ("internal_only", "Medium"),
                ("patent_pending", "Medium")
            ]
            for kw, sev in default_keywords:
                cursor.execute(
                    "INSERT INTO threat_keywords (keyword, severity, created_at) VALUES (?, ?, ?)",
                    (kw, sev, datetime.now().strftime("%Y-%m-%d %H:%M:%S"))
                )
        
        conn.commit()
        conn.close()
        logging.info("SQLite database schema initialized successfully with custom enterprise extensions.")

    @staticmethod
    def get_connection():
        return sqlite3.connect(AppConfig.DB_PATH)
