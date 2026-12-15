"""Dashboard Summary & Analytics REST endpoints."""

from app.core.security import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.services.dashboard_service import get_dashboard_analytics, get_dashboard_summary
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

router = APIRouter(prefix="/dashboard", tags=["Dashboard & Analytics"])


@router.get("/summary")
def dashboard_summary(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    return get_dashboard_summary(db, current_user.id)


@router.get("/analytics")
def dashboard_analytics(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    return get_dashboard_analytics(db, current_user.id)
