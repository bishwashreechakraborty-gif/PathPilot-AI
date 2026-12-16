"""Knowledge Graph REST endpoint."""

from app.core.security import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.services.knowledge_graph_service import build_student_knowledge_graph
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

router = APIRouter(prefix="/knowledge-graph", tags=["Knowledge Graph"])


@router.get("")
def get_knowledge_graph(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    return build_student_knowledge_graph(db, current_user.id)
