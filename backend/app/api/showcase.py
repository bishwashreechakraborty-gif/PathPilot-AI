"""Technical Showcase REST endpoint."""

from app.core.security import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.services.showcase_service import get_technical_showcase
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

router = APIRouter(prefix="/showcase", tags=["Technical Showcase"])


@router.get("")
def get_showcase(
    _current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    return get_technical_showcase(db)
