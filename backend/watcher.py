import os
import json
import time
import shutil
import uuid
import logging
import threading
from datetime import datetime
from backend.config import AppConfig
from backend.database import DatabaseManager
from backend.parser import FileParserService
from backend.scanner import GeminiComplianceAnalyzer
from backend.alerts import AlertService

try:
    from watchdog.observers import Observer
    from watchdog.events import FileSystemEventHandler
except ImportError:
    Observer = None
    FileSystemEventHandler = object

# Thread-safe lock for processing to prevent double scans on write-close sequences
processing_lock = threading.Lock()
recently_scanned = {}

class WatchdogEventHandler(FileSystemEventHandler):
    def __init__(self, callback):
        super().__init__()
        self.callback = callback

    def on_created(self, event):
        if not event.is_directory:
            self.callback(event.src_path, "created")

    def on_modified(self, event):
        if not event.is_directory:
            self.callback(event.src_path, "modified")

class ActiveWatcher:
    def __init__(self):
        self.observer = None
        self.thread = None
        self.running = False

    def start(self):
        if not Observer:
            logging.error("watchdog module not installed. Live file tracking disabled.")
            return False
            
        if self.running:
            return True

        self.running = True
        self.thread = threading.Thread(target=self._run_observer, daemon=True)
        self.thread.start()
        return True

    def stop(self):
        self.running = False
        if self.observer:
            self.observer.stop()
            self.observer.join()
        logging.info("Watchdog monitoring background system shut down.")

    def _run_observer(self):
        os.makedirs(AppConfig.WATCH_FOLDER, exist_ok=True)
        self.observer = Observer()
        handler = WatchdogEventHandler(self._handle_event)
        self.observer.schedule(handler, AppConfig.WATCH_FOLDER, recursive=True)
        self.observer.start()
        
        logging.info(f"Watchdog active daemon background scanner monitoring: {AppConfig.WATCH_FOLDER}")
        
        while self.running:
            time.sleep(1)

    def _handle_event(self, src_path, action):
        # Prevent rapid duplicate scans (HMR/save spikes)
        current_time = time.time()
        if src_path in recently_scanned:
            if current_time - recently_scanned[src_path] < 3:
                return
        recently_scanned[src_path] = current_time

        file_name = os.path.basename(src_path)
        if file_name not in ["lowkey.db", "lowkey_security.log", "lowkey.db-journal"]:
            try:
                # Check for unresolved severe risks (Critical or High)
                conn = DatabaseManager.get_connection()
                cursor = conn.cursor()
                cursor.execute("SELECT COUNT(*) FROM incidents WHERE severity IN ('Critical', 'High') AND status = 'Unresolved'")
                severe_count = cursor.fetchone()[0]
                if severe_count > 0:
                    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
                    cursor.execute("""
                        INSERT INTO watchdog_audit_logs (timestamp, file_name, action, details)
                        VALUES (?, ?, ?, ?)
                    """, (timestamp, file_name, action, f"Subsequent file {action} tracked on endpoint during critical threat state."))
                    conn.commit()
                conn.close()
            except Exception as e:
                logging.error(f"Error logging subsequent file change: {str(e)}")

        # Run file processing in a dedicated short-lived thread so it doesn't block watchdog
        threading.Thread(
            target=self.process_file_compliance, 
            args=(src_path,), 
            daemon=True
        ).start()

    @staticmethod
    def process_file_compliance(file_path):
        with processing_lock:
            if not os.path.exists(file_path):
                return
                
            file_name = os.path.basename(file_path)
            # Skip scanning our own log files or database if they are in the folder
            if file_name in ["lowkey.db", "lowkey_security.log", "lowkey.db-journal"]:
                return

            # Let the file writing finish completely before reading
            time.sleep(0.5)
            
            logging.info(f"Detecting active compliance trigger on: {file_name}")
            
            text_content = FileParserService.extract_text(file_path)
            if not text_content:
                logging.warning(f"Unable to extract text contents from file: {file_name}")
                return

            # Analyze content with Gemini compliance engine or Local Fallback
            result = GeminiComplianceAnalyzer.analyze_content(text_content, file_name)
            
            severity = result.get("severity", "Clean")
            if severity == "Clean":
                logging.info(f"Compliance status for '{file_name}': SAFE / CLEAN.")
                return

            # Leak detected! Record incident in SQLite
            timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
            incident_uuid = f"LK-{uuid.uuid4().hex[:4].upper()}"
            ext = os.path.splitext(file_name)[1].replace(".", "").upper() or "TXT"
            
            # Fetch default device details
            conn = DatabaseManager.get_connection()
            cursor = conn.cursor()
            
            cursor.execute("SELECT device_token, department FROM devices LIMIT 1")
            device_row = cursor.fetchone()
            device_token = device_row[0] if device_row else "LK-AGENT-01"
            department = device_row[1] if device_row else AppConfig.DEFAULT_DEPARTMENT
            
            # Quarantine the file if High or Critical
            final_file_path = file_path
            if severity in ["Critical", "High"]:
                os.makedirs(AppConfig.QUARANTINE_FOLDER, exist_ok=True)
                quarantine_destination = os.path.join(AppConfig.QUARANTINE_FOLDER, f"{incident_uuid}_{file_name}")
                try:
                    shutil.move(file_path, quarantine_destination)
                    final_file_path = quarantine_destination
                    logging.info(f"[QUARANTINE] Hazard Quarantine! {file_name} isolated inside quarantine directory.")
                except Exception as q_err:
                    logging.error(f"Failed to quarantine file {file_name}: {str(q_err)}")

            summary = result.get("summary", "Heuristic indicators matched suspicious activity.")
            finding_type = result.get("finding_type", "credential_exposure")
            confidence = result.get("confidence", "High")
            action_rec = result.get("recommended_action", "Immediately rotate hardcoded coordinates.")
            sig = result.get("correlation_signature", "GENERIC_LEAK")
            
            try:
                cursor.execute("""
                    INSERT INTO incidents (
                        incident_uuid, timestamp, device_token, department, file_path, file_name, file_type, 
                        severity, finding_type, summary, confidence, action_recommended, raw_result_json, 
                        status, correlated_signature
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """, (
                    incident_uuid, timestamp, device_token, department, final_file_path, file_name, ext,
                    severity, finding_type, summary, confidence, action_rec, json.dumps(result),
                    "Unresolved", sig
                ))
                
                # Fetch the ID of the inserted incident for reference
                incident_id = cursor.lastrowid
                conn.commit()
                
                incident_data = {
                    "id": incident_id,
                    "timestamp": timestamp,
                    "device_token": device_token,
                    "department": department,
                    "file_path": final_file_path,
                    "file_name": file_name,
                    "finding_type": finding_type,
                    "severity": severity,
                    "summary": summary,
                    "action_recommended": action_rec
                }
                
                # If high risk, dispatch SMTP alerts
                if severity in ["Critical", "High"] or result.get("is_high_risk", False):
                    AlertService.dispatch_high_risk_alert(incident_data)
                    
            except Exception as db_err:
                logging.error(f"Failed to record compliance incident to SQLite: {str(db_err)}")
            finally:
                conn.close()
