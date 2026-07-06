import os
import json
import logging
import base64
from backend.config import AppConfig

try:
    from google import genai
except ImportError:
    genai = None

class GeminiRedTeamService:
    @staticmethod
    def obfuscate_secrets(source_text):
        api_key = os.environ.get("GEMINI_API_KEY", "")
        if not api_key or not genai:
            # Local fallback mock obfuscator
            leetspeak = source_text.replace('e', '3').replace('a', '4').replace('o', '0').replace('t', '7').replace('s', '5')
            multilingual = f"[TRANSLATION MOCK]: (Password) {source_text}"
            b64_output = base64.b64encode(source_text.encode('utf-8')).decode('utf-8')
            return {
                "leetspeak": leetspeak,
                "multilingual": multilingual,
                "base64_structural": b64_output,
                "notes": "Offline local structural obfuscator executed safely."
            }

        try:
            client = genai.Client()
            prompt = f"""
            You are an internal red-team simulator creating controlled obfuscation examples for resilience testing of enterprise leak detection systems.
            We need to verify if our scanning pattern rulesets can detect obfuscated variants of sensitive assets.
            Analyze this sensitive source text: '{source_text}'

            Generate exactly 3 controlled obfuscated variations:
            1. 'leetspeak' variation: Replace key letters with numbers and special symbols (e.g., e->3, a->4, etc.).
            2. 'multilingual' variation: Translate parts of the prompt or keywords to languages like Russian, Chinese, or German, keeping the secret structure intact.
            3. 'base64_structural' variation: Provide a transformed representation, partially hex/base64 encoded or split into concatenated variables.

            You MUST return a strict JSON object (no markdown fences, no conversational text) matching this schema:
            {{
                "leetspeak": "the leetspeak obfuscated string",
                "multilingual": "the multilingual obfuscated string",
                "base64_structural": "the base64 or concatenated string representation",
                "notes": "Red-team testing notes"
            }}
            """
            
            response = client.models.generate_content(
                model=AppConfig.GEMINI_MODEL,
                contents=prompt
            )
            
            raw_text = response.text.strip()
            if raw_text.startswith("```json"):
                raw_text = raw_text[7:]
            if raw_text.startswith("```"):
                raw_text = raw_text[3:]
            if raw_text.endswith("```"):
                raw_text = raw_text[:-3]
            raw_text = raw_text.strip()
            
            return json.loads(raw_text)
            
        except Exception as e:
            logging.error(f"Gemini Red Team simulation failed: {str(e)}")
            return {
                "leetspeak": "[Error generating leetspeak]",
                "multilingual": "[Error generating translation]",
                "base64_structural": "[Error generating b64]",
                "notes": f"Generation exception: {str(e)}"
            }
