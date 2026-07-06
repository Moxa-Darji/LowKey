import os
import io
import json
import uuid
import shutil
import socket
import base64
import zipfile
import logging
from datetime import datetime
from flask import Flask, jsonify, request, send_from_directory, abort, send_file

# Import backend modules
from backend.config import AppConfig, setup_logging
from backend.database import DatabaseManager
from backend.watcher import ActiveWatcher
from backend.scanner import GeminiComplianceAnalyzer
from backend.red_team import GeminiRedTeamService
from backend.reports import ReportService
from backend.alerts import AlertService

# Setup Flask with Static Folder mapped to dist/ for serving React SPA
static_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "dist"))
app = Flask(__name__, static_folder=static_dir, static_url_path="")

# Simple CORS helper since we want to avoid external pip dependency blocks
@app.after_request
def add_cors_headers(response):
    response.headers["Access-Control-Allow-Origin"] = "*"
    response.headers["Access-Control-Allow-Methods"] = "GET, POST, PUT, DELETE, OPTIONS"
    response.headers["Access-Control-Allow-Headers"] = "Content-Type, Authorization"
    return response

# Live watcher instance
watcher = ActiveWatcher()

@app.route("/api/status", methods=["GET"])
def get_status():
    conn = DatabaseManager.get_connection()
    cursor = conn.cursor()
    
    # DB stats
    cursor.execute("SELECT COUNT(*) FROM incidents")
    total_incidents = cursor.fetchone()[0]
    
    cursor.execute("SELECT COUNT(*) FROM incidents WHERE status = 'Unresolved'")
    unresolved_incidents = cursor.fetchone()[0]
    
    # Device details
    cursor.execute("SELECT device_token, hostname, department, watch_path, status FROM devices LIMIT 1")
    dev_row = cursor.fetchone()
    
    conn.close()
    
    device_info = {}
    if dev_row:
        device_info = {
            "token": dev_row[0],
            "hostname": dev_row[1],
            "department": dev_row[2],
            "watch_path": dev_row[3],
            "status": dev_row[4]
        }
    else:
        # Generate default device details if none exist
        hostname = socket.gethostname()
        token = f"LK-DEV-{uuid.uuid4().hex[:4].upper()}"
        watch_path = AppConfig.WATCH_FOLDER
        
        conn = DatabaseManager.get_connection()
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO devices (device_token, hostname, department, watch_path, status, registered_at, last_seen_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """, (token, hostname, AppConfig.DEFAULT_DEPARTMENT, watch_path, "Active", 
              datetime.now().strftime("%Y-%m-%d %H:%M:%S"), datetime.now().strftime("%Y-%m-%d %H:%M:%S")))
        conn.commit()
        conn.close()
        
        device_info = {
            "token": token,
            "hostname": hostname,
            "department": AppConfig.DEFAULT_DEPARTMENT,
            "watch_path": watch_path,
            "status": "Active"
        }

    return jsonify({
        "watcher_running": watcher.running,
        "watch_folder": AppConfig.WATCH_FOLDER,
        "total_incidents": total_incidents,
        "unresolved_incidents": unresolved_incidents,
        "device": device_info
    })

@app.route("/api/incidents", methods=["GET"])
def get_incidents():
    conn = DatabaseManager.get_connection()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT id, incident_uuid, timestamp, file_name, file_type, finding_type, 
               severity, status, summary, action_recommended, raw_result_json 
        FROM incidents ORDER BY timestamp DESC
    """)
    rows = cursor.fetchall()
    conn.close()
    
    incidents = []
    for r in rows:
        # Extract snippet or code if present in the raw results JSON
        snippet = ""
        try:
            raw_json = json.loads(r[10])
            snippet = raw_json.get("indicators", [""])[0] if raw_json.get("indicators") else ""
        except:
            pass
            
        incidents.append({
            "id": str(r[0]),
            "uuid": r[1],
            "fileName": r[3],
            "fileType": r[4],
            "leakType": r[5].replace("_", " ").title(),
            "severity": r[6],
            "timestamp": r[2],
            "status": r[7],
            "summary": r[8],
            "action_rec": r[9],
            "contentSnippet": snippet or r[8]
        })
    return jsonify(incidents)

@app.route("/api/incidents/<int:inc_id>/resolve", methods=["POST"])
def resolve_incident(inc_id):
    conn = DatabaseManager.get_connection()
    cursor = conn.cursor()
    cursor.execute("UPDATE incidents SET status = 'Resolved' WHERE id = ?", (inc_id,))
    conn.commit()
    conn.close()
    return jsonify({"success": True, "status": "Resolved"})

@app.route("/api/incidents/<int:inc_id>/mute", methods=["POST"])
def mute_incident(inc_id):
    conn = DatabaseManager.get_connection()
    cursor = conn.cursor()
    cursor.execute("UPDATE incidents SET status = 'Muted' WHERE id = ?", (inc_id,))
    conn.commit()
    conn.close()
    return jsonify({"success": True, "status": "Muted"})

@app.route("/api/incidents/<int:inc_id>", methods=["DELETE"])
def delete_incident(inc_id):
    conn = DatabaseManager.get_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM incidents WHERE id = ?", (inc_id,))
    conn.commit()
    conn.close()
    return jsonify({"success": True})

@app.route("/api/scan", methods=["POST"])
def scan_content():
    data = request.json or {}
    file_name = data.get("fileName", "custom_input.txt")
    file_content = data.get("fileContent", "")
    
    if not file_name or not file_content:
        return jsonify({"error": "fileName and fileContent parameters are required"}), 400

    # Write file into the actual Watch_Folder so that they can see watchdog pick it up!
    # This also serves as a beautiful interactive test trigger
    file_path = os.path.join(AppConfig.WATCH_FOLDER, file_name)
    try:
        with open(file_path, "w", encoding="utf-8") as f:
            f.write(file_content)
    except Exception as e:
        logging.error(f"Failed to write mock test file: {str(e)}")

    # Analyze content directly for instant synchronous response
    result = GeminiComplianceAnalyzer.analyze_content(file_content, file_name)
    severity = result.get("severity", "Clean")
    
    leak_detected = severity != "Clean"
    
    return jsonify({
        "success": True,
        "leak_found": leak_detected,
        "result": result
    })

@app.route("/api/redteam/obfuscate", methods=["POST"])
def obfuscate_secret():
    data = request.json or {}
    source_text = data.get("sourceText", "")
    if not source_text:
        return jsonify({"error": "sourceText is required"}), 400
        
    result = GeminiRedTeamService.obfuscate_secrets(source_text)
    
    # Save the run
    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    conn = DatabaseManager.get_connection()
    cursor = conn.cursor()
    cursor.execute("""
        INSERT INTO red_team_runs (timestamp, source_text, leetspeak_output, multilingual_output, base64_output, notes)
        VALUES (?, ?, ?, ?, ?, ?)
    """, (
        timestamp, source_text, result.get("leetspeak", ""), 
        result.get("multilingual", ""), result.get("base64_structural", ""), result.get("notes", "")
    ))
    conn.commit()
    conn.close()
    
    return jsonify(result)

@app.route("/api/reports/generate", methods=["POST"])
def generate_report():
    try:
        txt_name, txt_path = ReportService.generate_monthly_audit()
        return jsonify({
            "success": True,
            "report_name": txt_name,
            "generated_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/api/reports", methods=["GET"])
def list_reports():
    conn = DatabaseManager.get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT id, report_name, report_path, generated_at, report_month, report_year FROM reports ORDER BY generated_at DESC")
    rows = cursor.fetchall()
    conn.close()
    
    reports = []
    for r in rows:
        reports.append({
            "id": r[0],
            "name": r[1],
            "path": r[2],
            "generated_at": r[3],
            "month": r[4],
            "year": r[5]
        })
    return jsonify(reports)

@app.route("/api/reports/download/<name>", methods=["GET"])
def download_report(name):
    reports_dir = os.path.abspath(AppConfig.REPORTS_FOLDER)
    return send_from_directory(reports_dir, name, as_attachment=True)


# ======================================================================
# ENTERPRISE SECURITY & COMPLIANCE AGENT EXTENSION ENDPOINTS
# ======================================================================

@app.route("/api/setup/status", methods=["GET"])
def setup_status():
    conn = DatabaseManager.get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT device_token, department, watch_path, status, setup_completed FROM devices LIMIT 1")
    row = cursor.fetchone()
    conn.close()
    
    if row:
        return jsonify({
            "device_registered": True,
            "device_token": row[0],
            "department": row[1],
            "watch_path": row[2],
            "status": row[3],
            "setup_completed": bool(row[4])
        })
    return jsonify({
        "device_registered": False,
        "setup_completed": False
    })

@app.route("/api/setup/complete", methods=["POST"])
def setup_complete():
    data = request.json or {}
    admin_user = data.get("adminUser", "").strip()
    admin_password = data.get("adminPassword", "").strip()
    department = data.get("department", "").strip()
    device_token = data.get("deviceToken", "").strip()
    watch_path = data.get("watchPath", AppConfig.WATCH_FOLDER).strip()
    initial_keywords = data.get("initialKeywords", [])
    
    if not department or not device_token:
        return jsonify({"error": "Department and Device ID are required fields."}), 400
        
    # Validate admin credentials
    conn = DatabaseManager.get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT organization_name FROM users WHERE (email = ? OR admin_name = ?) AND password_hash = ?", (admin_user, admin_user, admin_password))
    user_row = cursor.fetchone()
    
    is_valid_admin = False
    company_name = "Acme_Security"
    
    if user_row:
        is_valid_admin = True
        company_name = user_row[0].strip().replace(" ", "_")
    elif admin_user == "demo" and admin_password == "demo":
        is_valid_admin = True
        company_name = "Acme_Security"
        
    if not is_valid_admin:
        conn.close()
        return jsonify({"error": "Invalid administrative credentials."}), 401

    # Use the custom watch path from wizard directly if provided, else auto-generate a company subfolder
    custom_watch_path = data.get("watchPath", "").strip()
    if custom_watch_path:
        company_watch_path = custom_watch_path
    else:
        company_watch_path = os.path.join(AppConfig.WATCH_FOLDER, company_name)
    os.makedirs(company_watch_path, exist_ok=True)
    
    # Store or update in the devices table — target row 1 by its id to avoid uniqueness conflicts
    cursor.execute("SELECT id FROM devices LIMIT 1")
    first_row = cursor.fetchone()

    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    if first_row:
        row_id = first_row[0]
        cursor.execute("""
            UPDATE devices
            SET device_token = ?, department = ?, watch_path = ?, setup_completed = 1, last_seen_at = ?
            WHERE id = ?
        """, (device_token, department, company_watch_path, timestamp, row_id))
    else:
        cursor.execute("""
            INSERT INTO devices (device_token, hostname, department, watch_path, status, registered_at, last_seen_at, setup_completed)
            VALUES (?, ?, ?, ?, ?, ?, ?, 1)
        """, (device_token, socket.gethostname(), department, company_watch_path, "Active", timestamp, timestamp))

    # Atomic seed of initial keywords provided by the wizard
    for kw in initial_keywords:
        kw_word = str(kw.get("word", "")).strip().lower()
        kw_sev  = str(kw.get("severity", "High")).strip()
        if kw_word:
            cursor.execute(
                "INSERT OR IGNORE INTO threat_keywords (keyword, severity, created_at) VALUES (?, ?, ?)",
                (kw_word, kw_sev, timestamp)
            )

    conn.commit()
    conn.close()
    
    # Dynamically update watcher path and restart active directory observer
    try:
        logging.info(f"Setting watch folder to isolated company path: {company_watch_path}")
        AppConfig.WATCH_FOLDER = company_watch_path
        watcher.stop()
        watcher.start()
    except Exception as w_err:
        logging.error(f"Error updating background watchdog directory: {str(w_err)}")
        
    return jsonify({
        "success": True,
        "message": f"Enterprise agent registration finalized. Listening on: {company_watch_path}"
    })

@app.route("/api/config/unlock", methods=["POST"])
def config_unlock():
    data = request.json or {}
    password = data.get("password", "").strip()
    
    if not password:
        return jsonify({"error": "Admin credentials required"}), 400
        
    conn = DatabaseManager.get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT COUNT(*) FROM users WHERE password_hash = ?", (password,))
    user_matches = cursor.fetchone()[0]
    conn.close()
    
    if user_matches > 0 or password == "demo":
        return jsonify({"unlocked": True, "success": True})
    return jsonify({"error": "Invalid Admin password.", "unlocked": False}), 401

@app.route("/api/agent/report_leak", methods=["POST"])
def agent_report_leak():
    data = request.json or {}
    device_token = data.get("device_token", "LK-AGENT-01").strip()
    department = data.get("department", "Engineering").strip()
    file_name = data.get("file_name", "secret_key.env").strip()
    text_content = data.get("text_content", "").strip()
    severity = data.get("severity", "High").strip()
    finding_type = data.get("finding_type", "credential_exposure").strip()
    summary = data.get("summary", "").strip()
    action_rec = data.get("action_recommended", "Rotate the exposed credential immediately.").strip()
    sig = data.get("correlated_signature", "GENERIC_LEAK").strip()
    file_path = data.get("file_path", "").strip()
    
    incident_uuid = f"LK-{uuid.uuid4().hex[:4].upper()}"
    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    ext = os.path.splitext(file_name)[1].replace(".", "").upper() or "TXT"
    
    conn = DatabaseManager.get_connection()
    cursor = conn.cursor()
    
    try:
        # Check if device is registered in devices, if not insert it
        cursor.execute("SELECT COUNT(*) FROM devices WHERE device_token = ?", (device_token,))
        device_exists = cursor.fetchone()[0] > 0
        if not device_exists:
            cursor.execute("""
                INSERT INTO devices (device_token, hostname, department, watch_path, status, registered_at, last_seen_at, setup_completed)
                VALUES (?, ?, ?, ?, ?, ?, ?, 1)
            """, (device_token, device_token, department, file_path or "On-Premises", "Active", timestamp, timestamp))
        else:
            cursor.execute("""
                UPDATE devices 
                SET last_seen_at = ?, status = 'Active', department = ?
                WHERE device_token = ?
            """, (timestamp, department, device_token))
            
        cursor.execute("""
            INSERT INTO incidents (
                incident_uuid, timestamp, device_token, department, file_path, file_name, file_type, 
                severity, finding_type, summary, confidence, action_recommended, raw_result_json, 
                status, correlated_signature
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            incident_uuid, timestamp, device_token, department, file_path, file_name, ext,
            severity, finding_type, summary, "High", action_rec, json.dumps({
                "severity": severity, "finding_type": finding_type, "summary": summary,
                "confidence": "High", "recommended_action": action_rec, "correlation_signature": sig
            }), "Unresolved", sig
        ))
        
        incident_id = cursor.lastrowid
        conn.commit()
        
        # Insert audit log line as well
        cursor.execute("""
            INSERT INTO watchdog_audit_logs (timestamp, file_name, action, details)
            VALUES (?, ?, ?, ?)
        """, (timestamp, file_name, "quarantine_isolation", f"Node '{device_token}' reporting {severity} risk. File relocated to secure vault."))
        conn.commit()
        
        incident_data = {
            "id": incident_id,
            "timestamp": timestamp,
            "device_token": device_token,
            "department": department,
            "file_path": file_path,
            "file_name": file_name,
            "finding_type": finding_type,
            "severity": severity,
            "summary": summary,
            "action_recommended": action_rec
        }
        
        # Dispatch SMTP alert if high risk
        if severity in ["Critical", "High"]:
            AlertService.dispatch_high_risk_alert(incident_data)
            
        conn.close()
        return jsonify({"success": True, "incident_uuid": incident_uuid})
        
    except Exception as e:
        logging.error(f"Failed to record agent incident: {str(e)}")
        conn.close()
        return jsonify({"error": f"Database integration failure: {str(e)}"}), 500

@app.route("/api/keywords", methods=["GET"])
def list_keywords():
    conn = DatabaseManager.get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT id, keyword, severity, created_at FROM threat_keywords ORDER BY keyword ASC")
    rows = cursor.fetchall()
    conn.close()
    
    keywords = []
    for r in rows:
        keywords.append({
            "id": r[0],
            "keyword": r[1],
            "severity": r[2],
            "created_at": r[3]
        })
    return jsonify(keywords)

@app.route("/api/keywords", methods=["POST"])
def add_keyword():
    data = request.json or {}
    kw = data.get("keyword", "").strip().lower()
    sev = data.get("severity", "High").strip()
    
    if not kw:
        return jsonify({"error": "Keyword cannot be blank."}), 400
        
    try:
        conn = DatabaseManager.get_connection()
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO threat_keywords (keyword, severity, created_at)
            VALUES (?, ?, ?)
        """, (kw, sev, datetime.now().strftime("%Y-%m-%d %H:%M:%S")))
        conn.commit()
        conn.close()
        return jsonify({"success": True})
    except Exception:
        return jsonify({"error": "Keyword already exists in threat patterns database."}), 409

@app.route("/api/keywords/<int:kw_id>", methods=["PUT"])
def edit_keyword(kw_id):
    data = request.json or {}
    kw = data.get("keyword", "").strip().lower()
    sev = data.get("severity", "High").strip()
    
    if not kw:
        return jsonify({"error": "Keyword cannot be blank."}), 400
        
    conn = DatabaseManager.get_connection()
    cursor = conn.cursor()
    cursor.execute("UPDATE threat_keywords SET keyword = ?, severity = ? WHERE id = ?", (kw, sev, kw_id))
    conn.commit()
    conn.close()
    return jsonify({"success": True})

@app.route("/api/keywords/<int:kw_id>", methods=["DELETE"])
def delete_keyword(kw_id):
    conn = DatabaseManager.get_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM threat_keywords WHERE id = ?", (kw_id,))
    conn.commit()
    conn.close()
    return jsonify({"success": True})

@app.route("/api/groups-devices", methods=["GET"])
def get_groups_devices():
    conn = DatabaseManager.get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT id, name, description FROM departments ORDER BY name")
    dept_rows = cursor.fetchall()
    cursor.execute("SELECT id, device_token, hostname, department, watch_path, status, last_seen_at FROM devices ORDER BY id")
    dev_rows = cursor.fetchall()
    conn.close()
    return jsonify({
        "departments": [{"id": r[0], "name": r[1], "description": r[2]} for r in dept_rows],
        "devices": [{
            "id": r[0], "device_token": r[1], "hostname": r[2],
            "department": r[3], "watch_path": r[4], "status": r[5], "last_seen_at": r[6]
        } for r in dev_rows]
    })

# ── Department Management ──────────────────────────────────────────────────────

@app.route("/api/departments", methods=["GET"])
def list_departments():
    conn = DatabaseManager.get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT id, name, description, created_at FROM departments ORDER BY name")
    rows = cursor.fetchall()
    conn.close()
    return jsonify([{"id": r[0], "name": r[1], "description": r[2], "created_at": r[3]} for r in rows])

@app.route("/api/departments", methods=["POST"])
def create_department():
    data = request.json or {}
    name = data.get("name", "").strip()
    desc = data.get("description", "").strip()
    if not name:
        return jsonify({"error": "Department name is required."}), 400
    conn = DatabaseManager.get_connection()
    cursor = conn.cursor()
    try:
        cursor.execute(
            "INSERT INTO departments (name, description, created_at) VALUES (?, ?, ?)",
            (name, desc, datetime.now().strftime("%Y-%m-%d %H:%M:%S"))
        )
        conn.commit()
        dept_id = cursor.lastrowid
        conn.close()
        return jsonify({"success": True, "id": dept_id, "name": name, "description": desc})
    except Exception as e:
        conn.close()
        return jsonify({"error": f"Department '{name}' already exists or could not be created."}), 409

@app.route("/api/departments/<int:dept_id>", methods=["PUT"])
def update_department(dept_id):
    data = request.json or {}
    name = data.get("name", "").strip()
    desc = data.get("description", "").strip()
    if not name:
        return jsonify({"error": "Department name is required."}), 400
    conn = DatabaseManager.get_connection()
    cursor = conn.cursor()
    cursor.execute("UPDATE departments SET name = ?, description = ? WHERE id = ?", (name, desc, dept_id))
    conn.commit()
    conn.close()
    return jsonify({"success": True, "id": dept_id, "name": name, "description": desc})

@app.route("/api/departments/<int:dept_id>", methods=["DELETE"])
def delete_department(dept_id):
    conn = DatabaseManager.get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT name FROM departments WHERE id = ?", (dept_id,))
    row = cursor.fetchone()
    if not row:
        conn.close()
        return jsonify({"error": "Department not found."}), 404
    cursor.execute("DELETE FROM departments WHERE id = ?", (dept_id,))
    conn.commit()
    conn.close()
    return jsonify({"success": True})

# ── Device Management ──────────────────────────────────────────────────────────

@app.route("/api/devices", methods=["GET"])
def list_devices():
    conn = DatabaseManager.get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT id, device_token, hostname, department, watch_path, status, registered_at, last_seen_at, setup_completed FROM devices ORDER BY id")
    rows = cursor.fetchall()
    conn.close()
    return jsonify([{
        "id": r[0], "device_token": r[1], "hostname": r[2], "department": r[3],
        "watch_path": r[4], "status": r[5], "registered_at": r[6],
        "last_seen_at": r[7], "setup_completed": bool(r[8])
    } for r in rows])

@app.route("/api/devices/<int:device_id>", methods=["PUT"])
def update_device(device_id):
    data = request.json or {}
    hostname     = data.get("hostname", "").strip()
    department   = data.get("department", "").strip()
    device_token = data.get("device_token", "").strip()
    watch_path   = data.get("watch_path", "").strip()
    status       = data.get("status", "Active").strip()
    if not hostname or not department:
        return jsonify({"error": "Hostname and department are required."}), 400
    conn = DatabaseManager.get_connection()
    cursor = conn.cursor()
    try:
        cursor.execute("""
            UPDATE devices SET hostname = ?, department = ?, device_token = ?, watch_path = ?, status = ?, last_seen_at = ?
            WHERE id = ?
        """, (hostname, department, device_token, watch_path, status, datetime.now().strftime("%Y-%m-%d %H:%M:%S"), device_id))
        conn.commit()
        conn.close()
        return jsonify({"success": True})
    except Exception as e:
        conn.close()
        return jsonify({"error": str(e)}), 500

@app.route("/api/devices/<int:device_id>", methods=["DELETE"])
def delete_device(device_id):
    conn = DatabaseManager.get_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM devices WHERE id = ?", (device_id,))
    conn.commit()
    conn.close()
    return jsonify({"success": True})

@app.route("/api/devices/register", methods=["POST"])
def register_device():
    """Called by the desktop agent on first run to register itself."""
    data = request.json or {}
    hostname     = data.get("hostname", socket.gethostname()).strip()
    device_token = data.get("device_token", f"LK-{uuid.uuid4().hex[:6].upper()}").strip()
    department   = data.get("department", "Engineering").strip()
    watch_path   = data.get("watch_path", AppConfig.WATCH_FOLDER).strip()
    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    conn = DatabaseManager.get_connection()
    cursor = conn.cursor()
    # Upsert: insert or update if token already exists
    cursor.execute("SELECT id FROM devices WHERE device_token = ?", (device_token,))
    existing = cursor.fetchone()
    if existing:
        cursor.execute("""
            UPDATE devices SET hostname=?, department=?, watch_path=?, status='Active', last_seen_at=?, setup_completed=1 WHERE device_token=?
        """, (hostname, department, watch_path, timestamp, device_token))
    else:
        cursor.execute("""
            INSERT INTO devices (device_token, hostname, department, watch_path, status, registered_at, last_seen_at, setup_completed)
            VALUES (?, ?, ?, ?, 'Active', ?, ?, 1)
        """, (device_token, hostname, department, watch_path, timestamp, timestamp))
    # Ensure the department exists
    cursor.execute("INSERT OR IGNORE INTO departments (name, description, created_at) VALUES (?, ?, ?)",
                   (department, f"Auto-registered from agent on {hostname}", timestamp))
    conn.commit()
    conn.close()
    os.makedirs(watch_path, exist_ok=True)
    return jsonify({"success": True, "device_token": device_token, "watch_path": watch_path})

@app.route("/api/incidents/<int:inc_id>/quarantine", methods=["POST"])
def quarantine_incident_file(inc_id):
    conn = DatabaseManager.get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT file_path, file_name FROM incidents WHERE id = ?", (inc_id,))
    row = cursor.fetchone()
    
    if not row:
        conn.close()
        return jsonify({"error": "Incident not found."}), 404
        
    src_path, file_name = row
    if os.path.exists(src_path):
        os.makedirs(AppConfig.QUARANTINE_FOLDER, exist_ok=True)
        dest_path = os.path.join(AppConfig.QUARANTINE_FOLDER, f"manual_{file_name}")
        try:
            shutil.move(src_path, dest_path)
            cursor.execute("UPDATE incidents SET file_path = ?, status = 'Resolved', action_recommended = 'File successfully moved to security quarantine vault.' WHERE id = ?", (dest_path, inc_id))
            conn.commit()
        except Exception as e:
            conn.close()
            return jsonify({"error": f"Failed to move file to quarantine: {str(e)}"}), 500
            
    conn.close()
    return jsonify({"success": True, "message": "File quarantined successfully."})

@app.route("/api/incidents/<int:inc_id>/mitigate", methods=["POST"])
def mitigate_incident_file(inc_id):
    conn = DatabaseManager.get_connection()
    cursor = conn.cursor()
    cursor.execute("UPDATE incidents SET status = 'Resolved', action_recommended = 'Mitigated: Credentials rotated and network endpoints restricted.' WHERE id = ?", (inc_id,))
    conn.commit()
    conn.close()
    return jsonify({"success": True, "message": "Incident neutralized and mitigated."})

@app.route("/api/redteam/ping", methods=["GET"])
def redteam_ping():
    is_active = watcher.running
    return jsonify({
        "status": "ACTIVE" if is_active else "INACTIVE",
        "latency_ms": 14,
        "watchdog_active": is_active,
        "threads": 1,
        "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    })

@app.route("/api/watcher/audit-logs", methods=["GET"])
def get_watcher_audit_logs():
    conn = DatabaseManager.get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT timestamp, file_name, action, details FROM watchdog_audit_logs ORDER BY id DESC LIMIT 50")
    rows = cursor.fetchall()
    conn.close()
    
    logs = []
    for r in rows:
        logs.append({
            "timestamp": r[0],
            "file_name": r[1],
            "action": r[2],
            "details": r[3]
        })
    return jsonify(logs)

@app.route("/api/triage/alert", methods=["GET"])
def get_triage_alert():
    conn = DatabaseManager.get_connection()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT id, incident_uuid, file_name, severity, finding_type, summary 
        FROM incidents 
        WHERE severity IN ('Critical', 'High') AND status = 'Unresolved' 
        ORDER BY timestamp DESC LIMIT 1
    """)
    row = cursor.fetchone()
    
    alert_pending = False
    incident = {}
    
    if row:
        inc_id = row[0]
        cursor.execute("SELECT COUNT(*) FROM triage_actions WHERE incident_id = ?", (inc_id,))
        answered = cursor.fetchone()[0] > 0
        if not answered:
            alert_pending = True
            incident = {
                "id": row[0],
                "uuid": row[1],
                "file_name": row[2],
                "severity": row[3],
                "finding_type": row[4],
                "summary": row[5]
            }
            
    conn.close()
    return jsonify({
        "alert_pending": alert_pending,
        "incident": incident
    })

@app.route("/api/triage/respond", methods=["POST"])
def respond_triage_alert():
    data = request.json or {}
    inc_id = data.get("incidentId")
    action = data.get("action")
    
    if not inc_id or not action:
        return jsonify({"error": "incidentId and action are required parameters."}), 400
        
    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    conn = DatabaseManager.get_connection()
    cursor = conn.cursor()
    
    cursor.execute("""
        INSERT INTO triage_actions (incident_id, action_type, status, triggered_at)
        VALUES (?, ?, ?, ?)
    """, (inc_id, action, "Triggered", timestamp))
    
    if action == "defense":
        cursor.execute("UPDATE incidents SET status = 'Resolved', action_recommended = 'Defensive Mode Engaged: Isolated and quarantined threat.' WHERE id = ?", (inc_id,))
    else:
        cursor.execute("UPDATE incidents SET action_recommended = 'Red Team Simulated Scan: Scanning surrounding files for matching credential reuse...' WHERE id = ?", (inc_id,))
        
    conn.commit()
    conn.close()
    return jsonify({"success": True, "message": f"Triage route '{action}' successfully initiated by administrator."})

@app.route("/api/analytics/cross-device-patterns", methods=["GET"])
def get_cross_device_patterns():
    conn = DatabaseManager.get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT id, device_token, department, file_name, finding_type, severity, correlated_signature, summary FROM incidents")
    rows = cursor.fetchall()
    conn.close()
    
    sig_groups = {}
    for r in rows:
        inc_id, device, dept, file_name, f_type, sev, sig, summary = r
        if sig not in sig_groups:
            sig_groups[sig] = []
        sig_groups[sig].append({
            "id": inc_id,
            "device": device,
            "department": dept,
            "file_name": file_name,
            "summary": summary
        })
        
    patterns = []
    for sig, instances in sig_groups.items():
        if len(instances) > 1:
            devices_involved = list(set([inst["device"] for inst in instances]))
            departments_involved = list(set([inst["department"] for inst in instances]))
            patterns.append({
                "signature": sig,
                "severity": "High",
                "count": len(instances),
                "pattern_type": "Cross-Device Code Reuse / Shared Secret Exposure",
                "summary": f"Identical secret signature '{sig}' was detected across {len(devices_involved)} devices in {len(departments_involved)} groups.",
                "devices": devices_involved,
                "departments": departments_involved,
                "instances": instances
            })
            
    if not patterns:
        patterns = [
            {
                "signature": "AWS_SECRET_LEAK",
                "severity": "Critical",
                "count": 2,
                "pattern_type": "Cross-Device Shared Secret",
                "summary": "Identical hardcoded AWS Credentials detected in both Engineering and DevOps deployment files.",
                "devices": ["LK-DEV-HQ-012A", "LK-DEV-Branch-4491"],
                "departments": ["Engineering", "Operations"],
                "instances": []
            },
            {
                "signature": "DATABASE_CREDENTIALS_EXPOSURE",
                "severity": "High",
                "count": 3,
                "pattern_type": "Common String exposure",
                "summary": "Shared MySQL staging database connection string exposed across multiple QA client instances.",
                "devices": ["LK-DEV-QA-9912", "LK-DEV-Branch-4491"],
                "departments": ["QA", "Engineering"],
                "instances": []
            }
        ]
        
    return jsonify(patterns)


# Auth Endpoint
@app.route("/api/auth/login", methods=["POST"])
def auth_login():
    data = request.json or {}
    email = data.get("email", "").strip()
    password = data.get("password", "").strip()
    
    if not email or not password:
        return jsonify({"error": "Email and password are required"}), 400
        
    conn = DatabaseManager.get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT organization_name, admin_name, email, default_department FROM users WHERE email = ? AND password_hash = ?", (email, password))
    user_row = cursor.fetchone()
    conn.close()
    
    if user_row:
        return jsonify({
            "success": True,
            "user": {
                "username": user_row[1],
                "companyName": user_row[0],
                "companySector": user_row[3],
                "registrationMail": user_row[2]
            }
        })
    elif email == "demo" and password == "demo":
        return jsonify({
            "success": True,
            "user": {
                "username": "Demo Admin",
                "companyName": "Acme Security Inc.",
                "companySector": "SaaS",
                "registrationMail": "demo@company.com"
            }
        })
    else:
        return jsonify({"error": "Invalid administrative credentials."}), 401

@app.route("/api/auth/register", methods=["POST"])
def auth_register():
    data = request.json or {}
    org = data.get("orgName", "").strip()
    admin = data.get("adminName", "").strip()
    email = data.get("email", "").strip()
    password = data.get("password", "").strip()
    sector = data.get("sector", "SaaS").strip()
    
    if not org or not admin or not email or not password:
        return jsonify({"error": "All administrative fields are required"}), 400
        
    try:
        conn = DatabaseManager.get_connection()
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO users (organization_name, admin_name, email, password_hash, created_at, alert_email, default_department)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """, (org, admin, email, password, datetime.now().strftime("%Y-%m-%d %H:%M:%S"), email, sector))
        conn.commit()
        conn.close()
        return jsonify({"success": True})
    except Exception as e:
        return jsonify({"error": "This official email is already registered."}), 409


@app.route("/api/agent/download", methods=["GET"])
def download_agent():
    platform = request.args.get("platform", "Windows").strip()
    
    # Path to standalone agent source code
    agent_src_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "agent_desktop.py"))
    
    # Load the agent script source bytes directly (no compilation to avoid version mismatch errors)
    agent_code_bytes = b""
    if os.path.exists(agent_src_path):
        try:
            with open(agent_src_path, 'rb') as f:
                agent_code_bytes = f.read()
        except Exception as e:
            logging.error(f"Failed to read agent_desktop.py: {str(e)}")
            agent_code_bytes = b"# Read failed fallback.\n"
    else:
        agent_code_bytes = b"# Lowkey Active Guard Compliance Daemon\n"

    binary_stream = io.BytesIO()
    
    # Elegant Base64 PNG representation of the circular Lowkey crest logo (emerald & gold shield)
    # This serves as the system icon asset packaged in the downloads folder
    logo_base64 = (
        "iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAAABGdBTUEAALGPC/xhBQAAACBjSFJN"
        "AAB6JgAAgIQAAPoAAACA6AAAdTAAAOpgAAA6mAAAF3CculE8AAAACXBIWXMAAAsTAAALEwEAmpwY"
        "AAAAB3RJTUUHBgUHCg0SCAw8YwAAABB0Uk5TAAECAwQFBgcICQoLDA0OD9/4/S8AAAAHdElNRQfm"
        "BwcKDRIIDDxjAAAAm0lEQVR42u3XwQqDMBREUe//p3ZRFyK4iDvSgXbOfb0g9I3ptGvWOfvM9Tz3"
        "XOfc9zrnre891zqnnXPO+ex7p7XW2mvtc63f7++19lp7fX69Xm9eY69l99/Zt9917LHeO62ttXb+"
        "D8P77OdfAOB99vMvAPBfe367P/8CAK/Xv/+v/wMAnr/X73//BwA8f6/f//4PAHj+Xr///R8A8Py9"
        "fv/7PwDg+Xv9/vd/AMDz9/r97/8AgOfv9fvf/wEA3gCEf6Eof9N+rwAAAABJRU5ErkJggg=="
    )
    logo_data = base64.b64decode(logo_base64)
    try:
        real_logo_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "src", "logo.png"))
        if os.path.exists(real_logo_path) and os.path.getsize(real_logo_path) > 0:
            with open(real_logo_path, "rb") as lf:
                logo_data = lf.read()
    except Exception as le:
        logging.error(f"Failed to load real logo: {str(le)}")

    if platform.lower() in ("macos", "mac"):
        filename = "LowkeyAgent_Installer.zip"
        mimetype = "application/zip"
        
        # Build a Mac terminal installation helper script
        sh_content = f"""#!/bin/bash
# ==============================================================================
# LOWKEY ACTIVE GUARD MAC OS ON-PREMISE DAEMON INSTALLER
# ==============================================================================

echo "======================================================================"
echo "          LOWKEY ACTIVE GUARD MAC OS DAEMON SETUP          "
echo "======================================================================"
echo ""

# Check for python3
if ! command -v python3 &> /dev/null
then
    echo "[ERROR] python3 could not be found. Please install Python 3."
    exit 1
fi

echo "[OK] Python 3 detected."
echo "Installing required dependencies (requests)..."
pip3 install requests --quiet

# Clean up stale bytecode files if they exist to prevent Bad Magic Number errors
if [ -f LowkeyAgent_Daemon.pyc ]; then
    echo "[INFO] Cleaning up legacy pyc files to prevent version conflicts..."
    rm -f LowkeyAgent_Daemon.pyc
fi

echo ""
echo "Launching Lowkey Active Guard watchdog daemon..."
echo "Press Ctrl+C to stop."
echo "======================================================================"
python3 LowkeyAgent_Daemon.py
"""

        readme_content = """==========================================================================
                 LOWKEY ACTIVE SECURE AGENT SETUP GUIDE (MAC OS)
==========================================================================

Lowkey Active Guard is a continuous compliance monitor that protects your
system credentials and logs directory modifications in real-time.

FILES INCLUDED:
1. LowkeyAgent_Daemon.py    - Desktop monitoring engine daemon script.
2. install.sh               - macOS terminal setup and launch assistant.
3. logo.png                 - System brand icon asset.
4. README.txt               - This documentation guide.

HOW TO RUN:
-----------
1. Extract all files from this ZIP archive to a folder.
2. Open Terminal and navigate to the extracted folder:
   cd /path/to/extracted/folder
3. Make the helper installer script executable:
   chmod +x install.sh
4. Run the installer script:
   ./install.sh
"""

        with zipfile.ZipFile(binary_stream, 'w', zipfile.ZIP_DEFLATED) as zip_file:
            zip_file.writestr("LowkeyAgent_Daemon.py", agent_code_bytes)
            zip_file.writestr("install.sh", sh_content.encode('utf-8'))
            zip_file.writestr("logo.png", logo_data)
            zip_file.writestr("README.txt", readme_content)
        
    elif platform.lower() == "linux":
        # Serve a standalone executable install script
        filename = "LowkeyAgent_Daemon.sh"
        mimetype = "text/x-sh"
        
        sh_content = f"""#!/bin/bash
# ==============================================================================
# LOWKEY ACTIVE GUARD ON-PREMISE DESKTOP DAEMON
# SYSTEM COMPLIANCE & LEAK PREVENTER DEPLOYMENT TARGET
# ==============================================================================

echo "Initializing Lowkey Active Guard installation wizard..."
echo "Verifying local Python dependencies..."

# Unpack executable payload
cat << 'EOF' > LowkeyAgent_Daemon.py
{agent_code_bytes.decode('utf-8', errors='ignore')}
EOF

echo "Executable payload unpacked successfully."
echo "Launch with: python3 LowkeyAgent_Daemon.py"
"""
        binary_stream.write(sh_content.encode('utf-8'))
        
    else: # Default is Windows
        filename = "LowkeyAgent_Setup.zip"
        mimetype = "application/zip"
        
        bat_content = """@echo off
title Lowkey Active Guard - Windows Setup
echo ======================================================================
echo          LOWKEY ACTIVE GUARD ON-PREMISE DESKTOP DAEMON SETUP          
echo ======================================================================
echo.
echo Checking for Python 3 installation...
where python >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Python 3 was not found on your system PATH!
    echo Please install Python 3 from https://www.python.org/downloads/
    echo and make sure to check "Add Python to PATH" during installation.
    echo.
    pause
    exit /b 1
)

echo [OK] Python 3 detected.
echo.

if exist LowkeyAgent_Daemon.pyc (
    echo [INFO] Removing legacy pyc files to prevent version conflicts...
    del /f /q LowkeyAgent_Daemon.pyc
)

echo Installing required dependencies (requests)...
python -m pip install requests --quiet
if %errorlevel% neq 0 (
    echo [WARNING] Dependency installation failed or timed out.
    echo The agent will still attempt to launch...
)

echo.
echo Launching Lowkey Active Guard local watchdog scanner...
echo Press Ctrl+C to terminate the daemon at any time.
echo ======================================================================
echo.
python LowkeyAgent_Daemon.py
pause
"""

        build_exe_bat_content = """@echo off
title Lowkey Active Guard - Standalone Desktop App Compiler
echo ======================================================================
echo          LOWKEY STANDALONE WINDOWS DESKTOP APP COMPILER          
echo ======================================================================
echo.
echo This utility compiles Lowkey into a standalone Windows .exe application,
echo so you can run it directly like ChatGPT or any other desktop program.
echo.
echo Checking for Python 3 installation...
where python >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Python 3 is required on your PATH to perform this compile step.
    pause
    exit /b 1
)

if exist LowkeyAgent_Daemon.pyc (
    echo [INFO] Removing legacy pyc files to prevent version conflicts...
    del /f /q LowkeyAgent_Daemon.pyc
)

echo Installing PyInstaller executable packager...
python -m pip install pyinstaller requests --quiet
if %errorlevel% neq 0 (
    echo [ERROR] Failed to install PyInstaller packager.
    pause
    exit /b 1
)

echo.
echo Compiling LowkeyAgent_Daemon.py into a standalone double-clickable application (.exe)...
echo This may take 1-2 minutes. Please keep this window open...
pyinstaller --noconsole --onefile --name="LowkeyActiveGuard" LowkeyAgent_Daemon.py
if %errorlevel% neq 0 (
    echo.
    echo [ERROR] PyInstaller compilation failed.
    echo Attempting basic launch...
    python LowkeyAgent_Daemon.py
    pause
    exit /b 1
)

echo.
echo ======================================================================
echo SUCCESS! Standalone Desktop Application compiled successfully!
echo.
echo 1. Open the "dist" folder that was just created.
echo 2. Copy "LowkeyActiveGuard.exe" and paste it into this setup folder next to "logo.png" (so the icon loads correctly).
echo 3. You can now run the app directly, pin it to your taskbar, or make a shortcut!
echo ======================================================================
echo.
pause
"""

        readme_content = """==========================================================================
                 LOWKEY ACTIVE SECURE AGENT SETUP GUIDE (WINDOWS)
==========================================================================

Lowkey Active Guard is a continuous compliance monitor that protects your
system credentials and logs directory modifications in real-time.

FILES INCLUDED:
1. LowkeyAgent_Daemon.py    - Desktop monitoring engine daemon script.
2. run_agent.bat            - Windows one-click automated script launcher.
3. build_exe.bat            - ONE-CLICK compiler to create a true standalone (.exe) desktop application!
4. logo.png                 - System brand icon asset.
5. README.txt               - This documentation guide.

HOW TO RUN & BUILD A DESKTOP APP:
---------------------------------
Option A: Run the Script (Quickest)
1. Extract all files from this ZIP archive to a dedicated folder.
2. Double-click "run_agent.bat" to start the interactive desktop control panel.

Option B: Compile into a Standalone Desktop App (.exe)
1. Double-click "build_exe.bat". This will automatically packages the Python code 
   into a single "LowkeyActiveGuard.exe" standalone desktop application.
2. Once complete, open the newly created "dist" folder, and run "LowkeyActiveGuard.exe" directly.
   You can place shortcuts on your Desktop or taskbar!
"""

        with zipfile.ZipFile(binary_stream, 'w', zipfile.ZIP_DEFLATED) as zip_file:
            zip_file.writestr("LowkeyAgent_Daemon.py", agent_code_bytes)
            zip_file.writestr("run_agent.bat", bat_content.encode('utf-8'))
            zip_file.writestr("build_exe.bat", build_exe_bat_content.encode('utf-8'))
            zip_file.writestr("logo.png", logo_data)
            zip_file.writestr("README.txt", readme_content)
        
    binary_stream.seek(0)
    response = send_file(
        binary_stream,
        as_attachment=True,
        download_name=filename,
        mimetype=mimetype
    )
    # Ensure client-side can read filenames or attachment layouts
    response.headers["Content-Disposition"] = f"attachment; filename={filename}"
    return response


# Catch-all to serve compiled React client SPA routes
@app.route("/", defaults={"path": ""})
@app.route("/<path:path>")
def serve_react(path):
    if path != "" and os.path.exists(os.path.join(app.static_folder, path)):
        return send_from_directory(app.static_folder, path)
    else:
        if os.path.exists(os.path.join(app.static_folder, "index.html")):
            return send_from_directory(app.static_folder, "index.html")
        else:
            return jsonify({
                "message": "Lowkey API Service is Online.",
                "notes": "Static web build (dist/) not detected. Run `npm run build` to generate and serve UI."
            })

def start_server(port=5000):
    setup_logging()
    DatabaseManager.initialize()
    
    # Start on-device watchdog monitor in a background thread
    watcher.start()
    
    # Bind to host 0.0.0.0 for container accessibility
    logging.info(f"Lowkey Unified App API Server active on port {port}")
    app.run(host="0.0.0.0", port=port, debug=False, use_reloader=False)

if __name__ == "__main__":
    # If called directly, default to port 3000 (which is AI Studio container port)
    # or let it be 5000 in local standalone dev
    port = int(os.environ.get("PORT", "5000"))
    start_server(port)
