import os
import logging

try:
    import pypdf
except ImportError:
    pypdf = None

try:
    import docx2txt
except ImportError:
    docx2txt = None

class FileParserService:
    @staticmethod
    def extract_text(file_path):
        if not os.path.exists(file_path):
            logging.error(f"Target file does not exist: {file_path}")
            return None
            
        file_name = os.path.basename(file_path)
        ext = os.path.splitext(file_name)[1].lower()
        normalized_text = ""

        try:
            # 1. Parsing PDFs
            if ext == ".pdf":
                if pypdf:
                    with open(file_path, "rb") as f:
                        reader = pypdf.PdfReader(f)
                        for page in reader.pages:
                            text = page.extract_text()
                            if text:
                                normalized_text += text + "\n"
                else:
                    logging.warning("pypdf is missing. Bypassing PDF text extraction.")
                    normalized_text = f"[PDF Error: pypdf not installed. File: {file_name}]"
            
            # 2. Parsing DOCX
            elif ext == ".docx":
                if docx2txt:
                    normalized_text = docx2txt.process(file_path)
                else:
                    logging.warning("docx2txt is missing. Bypassing DOCX text extraction.")
                    normalized_text = f"[DOCX Error: docx2txt not installed. File: {file_name}]"

            # 3. Standard Text, Scripts, Logs, Env Files
            else:
                encodings = ["utf-8", "latin-1", "cp1252", "utf-16"]
                success = False
                for enc in encodings:
                    try:
                        with open(file_path, "r", encoding=enc) as f:
                            normalized_text = f.read()
                        success = True
                        break
                    except UnicodeDecodeError:
                        continue
                if not success:
                    logging.error(f"Unable to parse file encoding for file: {file_path}")
                    return None

            return normalized_text.strip()
            
        except Exception as e:
            logging.error(f"Error occurred while parsing file {file_name}: {str(e)}")
            return None
