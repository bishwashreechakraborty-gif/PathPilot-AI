"""Document upload, listing, detail, and deletion endpoints with strict student isolation."""

import uuid
from pathlib import Path

from app.core.config import get_settings
from app.core.rate_limit import limiter
from app.core.security import get_current_user
from app.db.session import get_db
from app.models.document import Document, DocumentChunk
from app.models.roadmap import ProgressRecord
from app.models.user import User
from app.rag.embeddings import get_embedding_service
from app.rag.pdf_processor import sanitize_filename, validate_and_extract_pdf
from app.rag.vector_store import get_vector_store
from app.schemas.documents import DocumentDetailOut, DocumentOut
from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Request, UploadFile, status
from sqlalchemy.orm import Session, joinedload

router = APIRouter(prefix="/documents", tags=["Documents"])


@router.post("/upload", response_model=DocumentOut, status_code=status.HTTP_201_CREATED)
@limiter.limit("20/minute")
async def upload_document(
    request: Request,
    file: UploadFile = File(...),
    subject_tag: str | None = Form(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DocumentOut:
    """Upload and index a PDF study document for the authenticated student."""
    settings = get_settings()
    settings.ensure_directories()

    safe_name = sanitize_filename(file.filename or "study_notes.pdf")
    file_bytes = await file.read()

    page_count, extracted_chunks = validate_and_extract_pdf(file_bytes, safe_name)

    doc_id = str(uuid.uuid4())
    user_upload_dir = Path(settings.UPLOAD_DIR) / current_user.id
    user_upload_dir.mkdir(parents=True, exist_ok=True)
    stored_path = user_upload_dir / f"{doc_id}_{safe_name}"
    stored_path.write_bytes(file_bytes)

    document = Document(
        id=doc_id,
        user_id=current_user.id,
        filename=safe_name,
        file_path=str(stored_path),
        file_size_bytes=len(file_bytes),
        page_count=page_count,
        chunk_count=len(extracted_chunks),
        subject_tag=subject_tag.strip()[:100] if subject_tag else None,
        status="processed",
    )
    db.add(document)

    embedder = get_embedding_service()
    vector_store = get_vector_store()

    texts = [c.text for c in extracted_chunks]
    embeddings = embedder.embed_texts(texts)

    chroma_ids: list[str] = []
    metadatas: list[dict] = []
    for chunk in extracted_chunks:
        chroma_id = f"{doc_id}_{chunk.chunk_index}"
        chroma_ids.append(chroma_id)
        metadatas.append(
            {
                "user_id": current_user.id,
                "document_id": doc_id,
                "filename": safe_name,
                "page_number": chunk.page_number,
                "chunk_index": chunk.chunk_index,
            }
        )
        db.add(
            DocumentChunk(
                document_id=doc_id,
                user_id=current_user.id,
                chunk_index=chunk.chunk_index,
                page_number=chunk.page_number,
                token_estimate=chunk.token_estimate,
                content_preview=chunk.text[:290],
                chroma_id=chroma_id,
            )
        )

    vector_store.upsert_chunks(
        ids=chroma_ids,
        embeddings=embeddings,
        documents=texts,
        metadatas=metadatas,
    )

    db.add(
        ProgressRecord(
            user_id=current_user.id,
            activity_type="document",
            reference_id=doc_id,
            hours_spent=0.5,
            notes=f"Uploaded and indexed '{safe_name}' ({page_count} pages)",
        )
    )
    db.commit()
    db.refresh(document)
    return DocumentOut.model_validate(document)


@router.get("", response_model=list[DocumentOut])
def list_documents(
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[DocumentOut]:
    docs = (
        db.query(Document)
        .filter(Document.user_id == current_user.id)
        .order_by(Document.created_at.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )
    return [DocumentOut.model_validate(d) for d in docs]


@router.get("/{document_id}", response_model=DocumentDetailOut)
def get_document_detail(
    document_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DocumentDetailOut:
    doc = (
        db.query(Document)
        .options(joinedload(Document.chunks))
        .filter(Document.id == document_id, Document.user_id == current_user.id)
        .first()
    )
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")
    return DocumentDetailOut.model_validate(doc)


@router.delete("/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_document(
    document_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    doc = (
        db.query(Document)
        .filter(Document.id == document_id, Document.user_id == current_user.id)
        .first()
    )
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")

    vector_store = get_vector_store()
    vector_store.delete_document_chunks(user_id=current_user.id, document_id=document_id)

    file_path = Path(doc.file_path)
    if file_path.exists():
        file_path.unlink(missing_ok=True)

    db.delete(doc)
    db.commit()
