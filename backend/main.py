# main.py
#
# A small server with one job: take a messy lecture-note PDF, and return
# cleaned, structured text. This is the piece that answers the interview
# question about "ingesting, cleaning, and structuring messy data."
#
# Run this later, once the mobile app (Part 1) is working. See README.md.

import re
from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
import fitz  # this is PyMuPDF — installed via requirements.txt

app = FastAPI(title="Study Planner PDF Cleaner")

# Allows the phone app to call this server. In a real production app
# you'd restrict this to your actual app's address, but for local
# development "allow everything" is fine.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def read_root():
    return {"message": "Study Planner backend is running."}


@app.post("/clean-pdf")
async def clean_pdf(file: UploadFile = File(...)):
    """
    Upload a PDF, get back cleaned text split into rough sections.

    Steps:
    1. Extract raw text from every page
    2. Clean it (remove repeated headers/footers, fix broken line
       breaks, strip page numbers, normalize whitespace)
    3. Split into rough "sections" as a stand-in for topics
    """
    file_bytes = await file.read()

    raw_pages = extract_text_per_page(file_bytes)
    cleaned_pages = [clean_text(page) for page in raw_pages]
    sections = split_into_sections(cleaned_pages)

    return {
        "filename": file.filename,
        "page_count": len(raw_pages),
        "cleaned_text": "\n\n".join(cleaned_pages),
        "sections": sections,
    }


def extract_text_per_page(file_bytes: bytes) -> list[str]:
    """Opens the PDF from memory and pulls raw text out of every page."""
    doc = fitz.open(stream=file_bytes, filetype="pdf")
    pages = [page.get_text() for page in doc]
    doc.close()
    return pages


def clean_text(text: str) -> str:
    """
    Cleans up common PDF text extraction messiness:
    - de-hyphenates words split across a line break (e.g. "algo-\nrithm" -> "algorithm")
    - collapses multiple blank lines / extra whitespace
    - strips standalone lines that are just a page number
    """
    # Fix hyphenated line breaks
    text = re.sub(r"-\n", "", text)

    # Remove lines that are just numbers (likely page numbers)
    lines = text.split("\n")
    lines = [line for line in lines if not re.fullmatch(r"\s*\d+\s*", line)]
    text = "\n".join(lines)

    # Collapse repeated whitespace/newlines
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)

    return text.strip()


def split_into_sections(cleaned_pages: list[str]) -> list[dict]:
    """
    Very simple starter heuristic: treat each page as one "section".
    This is intentionally basic — a good next step is detecting real
    headings (e.g. short, capitalized lines) instead of just using
    page boundaries.
    """
    sections = []
    for i, page_text in enumerate(cleaned_pages, start=1):
        if not page_text:
            continue
        first_line = page_text.split("\n")[0][:60]
        sections.append({
            "section_number": i,
            "title_guess": first_line,
            "text": page_text,
        })
    return sections
