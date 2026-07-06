import os
import json
import logging
from backend.config import AppConfig

# Modern Gemini Client Import
try:
    from google import genai
except ImportError:
    genai = None

class GeminiComplianceAnalyzer:
    @staticmethod
    def _get_threat_keywords():
        try:
            import sqlite3
            conn = sqlite3.connect(AppConfig.DB_PATH)
            cursor = conn.cursor()
            cursor.execute("SELECT keyword, severity FROM threat_keywords")
            rows = cursor.fetchall()
            conn.close()
            return rows
        except Exception as e:
            logging.error(f"Error fetching dynamic threat keywords: {str(e)}")
            return [
                ("api_key", "High"),
                ("aws_secret", "Critical"),
                ("private_key", "Critical"),
                ("confidential", "Medium"),
                ("internal_only", "Medium"),
                ("patent_pending", "Medium")
            ]

    @staticmethod
    def analyze_content(content, file_name):
        # 1. Check custom threat keywords first (deterministic protocol breach)
        keywords = GeminiComplianceAnalyzer._get_threat_keywords()
        content_lower = content.lower()
        for kw, sev in keywords:
            if kw.lower() in content_lower:
                return {
                    "severity": sev,
                    "finding_type": "protocol_breach",
                    "summary": f"Active protocol breach: File '{file_name}' contains restricted threat keyword/phrase '{kw}'.",
                    "confidence": "High",
                    "recommended_action": f"Remove the restricted word '{kw}' or contact your compliance administrator.",
                    "indicators": [f"Threat keyword '{kw}' matched in file content"],
                    "correlation_signature": f"KEYWORD_BREACH_{kw.upper().replace(' ', '_')}",
                    "is_high_risk": sev in ["Critical", "High"]
                }

        api_key = os.environ.get("GEMINI_API_KEY", "")
        if not api_key:
            logging.warning("GEMINI_API_KEY environment variable is not configured. Falling back to local heuristic scan.")
            return GeminiComplianceAnalyzer._local_heuristic_scan(content, file_name)
            
        if not genai:
            logging.warning("google-genai SDK is missing. Falling back to local heuristic scan.")
            return GeminiComplianceAnalyzer._local_heuristic_scan(content, file_name)

        try:
            # google-genai client initialization
            client = genai.Client()
            prompt = f"""
            You are an enterprise security compliance analyst specialized in credential leak detection, secret exposure discovery, and PII risk classification.
            Analyze the following text content from a file named '{file_name}' for critical data leaks, hardcoded credentials, active API keys, passwords, database URLs, or exposed personally identifiable information (PII).

            You MUST return a strict valid JSON object (and nothing else, no markdown fences, no conversational text) matching this schema structure:
            {{
                "severity": "Critical" | "High" | "Moderate" | "Low" | "Clean",
                "finding_type": "credential_exposure" | "pii" | "mixed" | "suspicious_config" | "clean" | "other",
                "summary": "Brief summary of the detected leak",
                "confidence": "High" | "Medium" | "Low",
                "recommended_action": "Actionable step to resolve this incident",
                "indicators": ["indicator reason 1", "indicator reason 2"],
                "correlation_signature": "normalized_signature_for_grouping_this_type_of_leak",
                "is_high_risk": true | false
            }}

            File content to analyze:
            ---
            {content[:4000]}
            ---
            """
            
            response = client.models.generate_content(
                model=AppConfig.GEMINI_MODEL,
                contents=prompt
            )
            
            raw_text = response.text.strip()
            # Clean up potential markdown blocks wrapped around the json
            if raw_text.startswith("```json"):
                raw_text = raw_text[7:]
            if raw_text.startswith("```"):
                raw_text = raw_text[3:]
            if raw_text.endswith("```"):
                raw_text = raw_text[:-3]
            raw_text = raw_text.strip()
            
            parsed = json.loads(raw_text)
            return parsed
            
        except Exception as e:
            logging.error(f"Gemini compliance scan failed: {str(e)}")
            return GeminiComplianceAnalyzer._local_heuristic_scan(content, file_name)

    @staticmethod
    def _local_heuristic_scan(content, file_name):
        # Reliable fallback local scanner
        content_lower = content.lower()
        severity = "Clean"
        finding_type = "clean"
        summary = "No immediate leak indicators matched."
        recommended_action = "Maintain regular file auditing protocols."
        indicators = []
        correlation_signature = "CLEAN"
        is_high_risk = False
        
        # Test for typical secret keys
        if "aws_secret" in content_lower or "aws_key" in content_lower:
            severity = "Critical"
            finding_type = "credential_exposure"
            summary = "Possible AWS Secret Key detected in plaintext."
            recommended_action = "Rotate the exposed AWS secret credentials immediately and update secure credentials vault."
            indicators.append("AWS keyword matched in script")
            correlation_signature = "AWS_SECRET_LEAK"
            is_high_risk = True
        elif "api_key" in content_lower or "apikey" in content_lower:
            severity = "High"
            finding_type = "credential_exposure"
            summary = "Exposed application API Key discovered."
            recommended_action = "Deprecate the exposed API token, create a fresh rotation, and move keys to .env configs."
            indicators.append("API key keyword identifier found")
            correlation_signature = "API_KEY_LEAK"
            is_high_risk = True
        elif "password" in content_lower and ("admin" in content_lower or "root" in content_lower):
            severity = "High"
            finding_type = "credential_exposure"
            summary = "Hardcoded superuser credential identifier in plaintext."
            recommended_action = "Remove plaintext administrator credentials immediately and configure database authentication blocks."
            indicators.append("Plaintext admin password phrase matched")
            correlation_signature = "ROOT_PWD_LEAK"
            is_high_risk = True
        elif "ssh-private" in content_lower or "-----begin open" in content_lower:
            severity = "Critical"
            finding_type = "credential_exposure"
            summary = "Raw Private SSH Key block exposed."
            recommended_action = "Revoke the SSH authorization from server authorized_keys list and generate new credentials."
            indicators.append("Raw SSH private key block pattern matched")
            correlation_signature = "SSH_KEY_LEAK"
            is_high_risk = True
        elif "mongodb+srv" in content_lower or "postgresql://" in content_lower:
            severity = "High"
            finding_type = "suspicious_config"
            summary = "Plaintext database connection string detected."
            recommended_action = "Extract database username and password parameters out of local configurations into system environment."
            indicators.append("Database protocol prefix found")
            correlation_signature = "DB_CONN_LEAK"
            is_high_risk = True

        return {
            "severity": severity,
            "finding_type": finding_type,
            "summary": summary,
            "confidence": "High" if severity != "Clean" else "Low",
            "recommended_action": recommended_action,
            "indicators": indicators,
            "correlation_signature": correlation_signature,
            "is_high_risk": is_high_risk
        }
