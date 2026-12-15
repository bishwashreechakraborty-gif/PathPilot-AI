"""Pydantic schemas for PDF document upload and management."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict


class DocumentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    filename: str
    file_size_bytes: int
    page_count: int
    chunk_count: int
    subject_tag: str | None = None
    status: str
    created_at: datetime


class DocumentChunkPreviewOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    chunk_index: int
    page_number: int
    token_estimate: int
    content_preview: str


class DocumentDetailOut(DocumentOut):
    chunks: list[DocumentChunkPreviewOut] = []
