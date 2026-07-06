import os
import smtplib
import logging
from datetime import datetime
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from backend.config import AppConfig
from backend.database import DatabaseManager

class AlertService:
    @staticmethod
    def dispatch_high_risk_alert(incident_data):
        target_email = AppConfig.ADMIN_ALERT_EMAIL
        if not target_email:
            logging.warning("No admin alert email target configured. Skipping mail dispatch.")
            return False

        # Write to SQLite Alerts database
        conn = DatabaseManager.get_connection()
        cursor = conn.cursor()
        
        timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        
        # Build alert email payload
        subject = f"🚨 {AppConfig.APP_NAME.upper()} SECURITY ALERT: High/Critical leak found in {incident_data['file_name']}"
        body = f"""
        ======================================================================
        LOWKEY AUTONOMOUS AGENT REPORT: THREAT ENVELOPE IS ACTIVE
        ======================================================================
        Timestamp: {incident_data['timestamp']}
        Device Token: {incident_data['device_token']}
        Department: {incident_data['department']}
        File Path: {incident_data['file_path']}
        Vulnerability: {incident_data['finding_type']}
        Severity: {incident_data['severity']}
        
        Summary Analysis:
        {incident_data['summary']}

        Heuristic Recommended Remediation Steps:
        {incident_data['action_recommended']}
        ======================================================================
        """

        success_status = "Failed"
        
        if AppConfig.SMTP_USER and AppConfig.SMTP_PASSWORD:
            try:
                msg = MIMEMultipart()
                msg['From'] = AppConfig.SMTP_USER
                msg['To'] = target_email
                msg['Subject'] = subject
                msg.attach(MIMEText(body, 'plain'))
                
                server = smtplib.SMTP(AppConfig.SMTP_HOST, AppConfig.SMTP_PORT)
                server.starttls()
                server.login(AppConfig.SMTP_USER, AppConfig.SMTP_PASSWORD)
                server.send_message(msg)
                server.quit()
                
                success_status = "Dispatched"
                logging.info(f"Compliance alert successfully emailed to: {target_email}")
            except Exception as e:
                logging.error(f"Failed to transmit SMTP warning message: {str(e)}")
        else:
            logging.warning("SMTP server credentials not configured. Warning logged to logbook database.")
            success_status = "Pending Credentials"

        try:
            cursor.execute("""
                INSERT INTO alerts (incident_id, sent_to, sent_at, alert_type, delivery_status)
                VALUES (?, ?, ?, ?, ?)
            """, (incident_data.get("id"), target_email, timestamp, "EMAIL", success_status))
            conn.commit()
        except Exception as ex:
            logging.error(f"Failed to record alert row in database: {str(ex)}")
            
        conn.close()
        return success_status == "Dispatched"
