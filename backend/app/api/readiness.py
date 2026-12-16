"""Career Readiness Intelligence Engine REST endpoint."""

from app.core.security import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.services.readiness_service import compute_career_readiness_intelligence
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

router = APIRouter(prefix="/readiness", tags=["Career Readiness Intelligence"])


@router.get("")
def get_readiness_intelligence(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    return compute_career_readiness_intelligence(db, current_user.id)
