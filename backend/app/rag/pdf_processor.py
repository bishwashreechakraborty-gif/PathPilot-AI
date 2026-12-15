"""PDF validation, PyMuPDF text extraction, cleaning, and overlapping chunking."""

import re
from dataclasses import dataclass
from pathlib import Path

import pymupdf
from app.core.config import get_settings
from fastapi import HTTPException, status
from langchain_text_splitters import RecursiveCharacterTextSplitter


@dataclass
class ExtractedChunk:
    chunk_index: int
    page_number: int
    text: str
    token_estimate: int


def sanitize_filename(filename: str) -> str:
    base = Path(filename or "document.pdf").name
    cleaned = re.sub(r"[^A-Za-z0-9._ -]", "_", base).strip()
    if not cleaned.lower().endswith(".pdf"):
        cleaned = f"{cleaned}.pdf"
    return cleaned[:200]


def clean_extracted_text(raw: str) -> str:
    """Normalize whitespace and strip non-printable control characters."""
    text = raw.replace("\x00", " ")
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def validate_and_extract_pdf(file_bytes: bytes, filename: str) -> tuple[int, list[ExtractedChunk]]:
    """Validate PDF magic bytes, size, readability, and split into overlapping chunks."""
    settings = get_settings()

    if not filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only PDF files (.pdf) are supported.",
        )

    if len(file_bytes) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded PDF file is empty.",
        )

    if len(file_bytes) > settings.max_upload_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File exceeds maximum allowed size of {settings.MAX_UPLOAD_SIZE_MB} MB.",
        )

    if not file_bytes.lstrip()[:5].startswith(b"%PDF-"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid file signature. Please upload a valid PDF document.",
        )

    try:
        doc = pymupdf.open(stream=file_bytes, filetype="pdf")
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unable to parse PDF file. The file may be corrupted or encrypted.",
        ) from exc

    try:
        page_count = len(doc)
        if page_count == 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="PDF contains no pages.",
            )

        splitter = RecursiveCharacterTextSplitter(
            chunk_size=settings.RAG_CHUNK_SIZE,
            chunk_overlap=settings.RAG_CHUNK_OVERLAP,
            separators=["\n\n", "\n", ". ", " ", ""],
        )

        chunks: list[ExtractedChunk] = []
        chunk_idx = 0
        for page_num in range(page_count):
            page = doc[page_num]
            cleaned = clean_extracted_text(page.get_text("text"))
            if not cleaned:
                continue
            for piece in splitter.split_text(cleaned):
                piece_clean = piece.strip()
                if len(piece_clean) < 20:
                    continue
                token_est = max(1, len(piece_clean.split()))
                chunks.append(
                    ExtractedChunk(
                        chunk_index=chunk_idx,
                        page_number=page_num + 1,
                        text=piece_clean,
                        token_estimate=token_est,
                    )
                )
                chunk_idx += 1

        if not chunks:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No extractable text found in PDF. Scanned image-only PDFs require OCR before upload.",
            )

        return page_count, chunks
    finally:
        doc.close()
