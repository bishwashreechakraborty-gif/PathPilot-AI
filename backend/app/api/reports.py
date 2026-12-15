"""Downloadable PDF Report REST endpoints."""

from app.core.security import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.services.report_service import generate_pdf_report
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import Response
from sqlalchemy.orm import Session

router = APIRouter(prefix="/reports", tags=["Reports"])


@router.get("/{report_type}")
def download_report(
    report_type: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if report_type not in {"progress", "skills", "roadmap"}:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported report type. Use 'progress', 'skills', or 'roadmap'.",
        )
    pdf_bytes, filename = generate_pdf_report(db, current_user, report_type)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
