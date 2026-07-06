import os
import uuid
import json
import logging
from datetime import datetime
from backend.config import AppConfig
from backend.database import DatabaseManager

class ReportService:
    @staticmethod
    def generate_monthly_audit():
        os.makedirs(AppConfig.REPORTS_FOLDER, exist_ok=True)
        now = datetime.now()
        report_month = now.strftime("%B")
        report_year = now.strftime("%Y")
        report_uuid = uuid.uuid4().hex[:6].upper()
        
        txt_name = f"Lowkey_Audit_Report_{report_month}_{report_year}_{report_uuid}.txt"
        json_name = f"Lowkey_Audit_Report_{report_month}_{report_year}_{report_uuid}.json"
        
        txt_path = os.path.join(AppConfig.REPORTS_FOLDER, txt_name)
        json_path = os.path.join(AppConfig.REPORTS_FOLDER, json_name)
        
        conn = DatabaseManager.get_connection()
        cursor = conn.cursor()
        
        # Gather stats
        cursor.execute("SELECT COUNT(*) FROM incidents")
        total_incidents = cursor.fetchone()[0]
        
        cursor.execute("SELECT COUNT(*) FROM incidents WHERE severity = 'Critical' AND status = 'Unresolved'")
        critical_unresolved = cursor.fetchone()[0]

        cursor.execute("SELECT COUNT(*) FROM incidents WHERE severity = 'High' AND status = 'Unresolved'")
        high_unresolved = cursor.fetchone()[0]

        cursor.execute("SELECT COUNT(*) FROM devices")
        total_devices = cursor.fetchone()[0]

        cursor.execute("SELECT COUNT(*) FROM alerts")
        total_alerts = cursor.fetchone()[0]

        # Get detailed rows
        cursor.execute("SELECT incident_uuid, timestamp, file_name, file_type, severity, finding_type, status, department, device_token, correlated_signature FROM incidents ORDER BY timestamp DESC")
        incidents_raw = cursor.fetchall()
        
        # Calculate Group Risk Scores based on unresolved incidents (Critical = 25, High = 10, Medium = 5)
        dept_scores = {}
        for r in incidents_raw:
            _, _, _, _, sev, _, status, dept, _, _ = r
            if status == "Unresolved":
                weight = 25 if sev == "Critical" else (10 if sev == "High" else 5)
                dept_scores[dept] = dept_scores.get(dept, 0) + weight
                
        # Analyze cross-device patterns (same signature found on multiple devices)
        sig_devices = {}
        for r in incidents_raw:
            _, _, file_name, _, _, _, _, _, dev, sig = r
            if sig != "CLEAN" and sig != "GENERIC_LEAK":
                if sig not in sig_devices:
                    sig_devices[sig] = set()
                sig_devices[sig].add(dev)
                
        cross_patterns = []
        for sig, devs in sig_devices.items():
            if len(devs) > 1:
                cross_patterns.append(f"Identical threat signature '{sig}' was replicated across {len(devs)} distinct hardware devices: {', '.join(devs)}.")
                
        # Build JSON document
        json_data = {
            "metadata": {
                "report_id": report_uuid,
                "timestamp": now.strftime("%Y-%m-%d %H:%M:%S"),
                "month": report_month,
                "year": report_year,
                "auditor": f"{AppConfig.APP_NAME} Central Sensor Agent"
            },
            "stats": {
                "total_monitored_devices": total_devices,
                "total_logged_incidents": total_incidents,
                "active_critical_risks": critical_unresolved,
                "active_high_risks": high_unresolved,
                "dispatched_alerts": total_alerts,
                "group_risk_scores": dept_scores,
                "cross_device_vulnerabilities_found": len(cross_patterns)
            },
            "incidents": [
                {
                    "uuid": r[0],
                    "timestamp": r[1],
                    "file_name": r[2],
                    "file_type": r[3],
                    "severity": r[4],
                    "finding_type": r[5],
                    "status": r[6],
                    "department": r[7],
                    "device": r[8]
                } for r in incidents_raw
            ]
        }
        
        with open(json_path, "w", encoding="utf-8") as jf:
            json.dump(json_data, jf, indent=4)
            
        # Build Text Document
        with open(txt_path, "w", encoding="utf-8") as tf:
            tf.write("======================================================================\n")
            tf.write(f"           {AppConfig.APP_NAME.upper()} ENTERPRISE SECURITY AUDIT COMPLIANCE REPORT\n")
            tf.write("======================================================================\n")
            tf.write(f"Generated On: {now.strftime('%Y-%m-%d %H:%M:%S')}\n")
            tf.write(f"Report ID:    {report_uuid}\n")
            tf.write(f"Audit Range:  {report_month} {report_year}\n")
            tf.write("----------------------------------------------------------------------\n\n")
            tf.write("I. ENTERPRISE FLEET METRICS:\n")
            tf.write(f" - Active Monitored Hardware: {total_devices} devices\n")
            tf.write(f" - Logged Leak Incidents:     {total_incidents} instances\n")
            tf.write(f" - Critical Risk Exposure:    {critical_unresolved} active\n")
            tf.write(f" - High Risk Exposure:        {high_unresolved} active\n")
            tf.write(f" - Dispatched Security Alerts: {total_alerts} messages\n\n")
            
            tf.write("II. DEPARTMENTAL (GROUP) COMPLIANCE RISK SCORES:\n")
            if dept_scores:
                for dept, score in dept_scores.items():
                    tf.write(f" - {dept:<20} | Risk Score: {score} pts (Unresolved severity weights)\n")
            else:
                tf.write(" - No active unresolved threats detected across any organizational groups.\n")
            tf.write("\n")
            
            tf.write("III. CROSS-DEVICE THREAT PATTERN SIMILARITY REPORT:\n")
            if cross_patterns:
                for pattern in cross_patterns:
                    tf.write(f" [REDUNDANT HAZARD] {pattern}\n")
            else:
                tf.write(" - Safe. No duplicate hardcoded string signatures or redundant leaks detected across hardware nodes.\n")
            tf.write("\n")
            
            tf.write("IV. DETAILED INCIDENT SUMMARY REGISTRY:\n")
            tf.write("Timestamp             | Severity | Type               | Status     | Group        | File Name\n")
            tf.write("-----------------------------------------------------------------------------------------------\n")
            for r in incidents_raw:
                tf.write(f"{r[1][:19]} | {r[4]:<8} | {r[5]:<18} | {r[6]:<10} | {r[7]:<12} | {r[2]}\n")
            tf.write("\n======================================================================\n")
            tf.write(f"                      END OF REPORT - {AppConfig.APP_NAME.upper()} SEC®\n")
            tf.write("======================================================================\n")

        # Save to SQLite reports list
        cursor.execute("""
            INSERT INTO reports (report_name, report_path, generated_at, report_month, report_year)
            VALUES (?, ?, ?, ?, ?)
        """, (txt_name, txt_path, now.strftime("%Y-%m-%d %H:%M:%S"), report_month, report_year))
        
        conn.commit()
        conn.close()
        
        logging.info(f"Compliance audit generated successfully. Location: {txt_path}")
        return txt_name, txt_path
