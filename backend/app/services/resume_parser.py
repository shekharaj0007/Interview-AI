import io
import re

from docx import Document
from PyPDF2 import PdfReader


def extract_text_from_pdf(content: bytes) -> str:
    reader = PdfReader(io.BytesIO(content))
    parts = []
    for page in reader.pages:
        text = page.extract_text()
        if text:
            parts.append(text)
    return "\n".join(parts)


def extract_text_from_docx(content: bytes) -> str:
    doc = Document(io.BytesIO(content))
    return "\n".join(p.text for p in doc.paragraphs if p.text.strip())


def parse_resume(content: bytes, filename: str) -> str:
    lower = filename.lower()
    if lower.endswith(".pdf"):
        return extract_text_from_pdf(content)
    if lower.endswith(".docx"):
        return extract_text_from_docx(content)
    if lower.endswith(".txt"):
        return content.decode("utf-8", errors="ignore")
    raise ValueError("Unsupported file type. Upload PDF, DOCX, or TXT.")


def extract_contact_info(text: str) -> dict[str, str]:
    email_match = re.search(r"[\w.+-]+@[\w-]+\.[\w.-]+", text)
    phone_match = re.search(r"(\+?\d[\d\s\-().]{8,}\d)", text)

    name = ""
    for line in text.split("\n")[:5]:
        line = line.strip()
        if line and "@" not in line and len(line.split()) <= 5:
            name = line
            break

    return {
        "name": name or "Unknown Candidate",
        "email": email_match.group(0) if email_match else "candidate@email.com",
        "phone": phone_match.group(0).strip() if phone_match else "",
    }
