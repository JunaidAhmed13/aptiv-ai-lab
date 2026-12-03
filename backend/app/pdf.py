"""PDF to plain text, in memory only. Files are never written to disk."""

import re

import pymupdf as fitz  # PyMuPDF


class PdfError(ValueError):
    pass


def pdf_to_text(data: bytes, filename: str = "file.pdf") -> str:
    try:
        doc = fitz.open(stream=data, filetype="pdf")
    except Exception as err:  # corrupt or not a PDF
        raise PdfError(f"{filename}: could not open as PDF ({err})") from err
    with doc:
        text = "\n".join(page.get_text("text") for page in doc)
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text).strip()
    if len(text) < 40:
        raise PdfError(f"{filename}: no readable text (scanned image PDF?)")
    return text
