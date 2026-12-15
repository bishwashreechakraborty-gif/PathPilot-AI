"""LangGraph Multi-Agent endpoint with persistent Conversation & Message storage."""

from typing import Any

from app.agents.orchestrator import execute_multi_agent_workflow
from app.core.rate_limit import limiter
from app.core.security import get_current_user
from app.db.base import utc_now
from app.db.session import get_db
from app.models.conversation import Conversation, Message
from app.models.user import User
from app.schemas.chat import MessageOut
from fastapi import APIRouter, Depends, HTTPException, Request, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

router = APIRouter(prefix="/agents", tags=["Multi-Agent AI"])


class AgentRunRequest(BaseModel):
    query: str = Field(..., min_length=2, max_length=3000)
    mode: str = Field(
        default="auto",
        pattern="^(auto|academic_tutor|skill_analysis|career_planning|quiz_agent|progress_monitoring)$",
    )
    conversation_id: str | None = None


class AgentRunResponse(BaseModel):
    conversation_id: str
    conversation_title: str
    user_message: MessageOut
    assistant_message: MessageOut
    selected_agent: str
    routing_method: str
    answer: str
    citations: list[dict]
    structured_data: dict[str, Any]
    trace: list[dict[str, Any]]
    retries: int
    llm_mode: str
    error: str | None = None


@router.post("/run", response_model=AgentRunResponse)
@limiter.limit("25/minute")
def run_agent_workflow(
    request: Request,
    payload: AgentRunRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AgentRunResponse:
    query = payload.query.strip()
    if payload.conversation_id:
        conversation = (
            db.query(Conversation)
            .filter(
                Conversation.id == payload.conversation_id,
                Conversation.user_id == current_user.id,
            )
            .first()
        )
        if not conversation:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Conversation not found",
            )
    else:
        title = f"[Agents] {query[:60]}" + ("..." if len(query) > 60 else "")
        conversation = Conversation(
            user_id=current_user.id,
            title=title,
            agent_mode=payload.mode,
        )
        db.add(conversation)
        db.flush()

    user_msg = Message(
        conversation_id=conversation.id,
        role="user",
        content=query,
        citations=[],
    )
    db.add(user_msg)
    db.flush()

    result = execute_multi_agent_workflow(
        db=db,
        user_id=current_user.id,
        query=query,
        requested_mode=payload.mode,
    )

    agent_label = result["selected_agent"].replace("_", " ").title()
    assistant_msg = Message(
        conversation_id=conversation.id,
        role="assistant",
        content=result["answer"],
        agent_name=f"{agent_label} Agent",
        citations=result["citations"],
        trace={
            "workflow_trace": result["trace"],
            "routing_method": result["routing_method"],
            "llm_mode": result["llm_mode"],
            "structured_data": result["structured_data"],
        },
    )
    db.add(assistant_msg)
    conversation.updated_at = utc_now()
    db.commit()
    db.refresh(user_msg)
    db.refresh(assistant_msg)

    return AgentRunResponse(
        conversation_id=conversation.id,
        conversation_title=conversation.title,
        user_message=MessageOut.model_validate(user_msg),
        assistant_message=MessageOut.model_validate(assistant_msg),
        selected_agent=result["selected_agent"],
        routing_method=result["routing_method"],
        answer=result["answer"],
        citations=result["citations"],
        structured_data=result["structured_data"],
        trace=result["trace"],
        retries=result["retries"],
        llm_mode=result["llm_mode"],
        error=result["error"],
    )
