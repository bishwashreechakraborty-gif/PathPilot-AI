"""RAG Academic Assistant & multi-conversation REST endpoints."""

from app.core.rate_limit import limiter
from app.core.security import get_current_user
from app.db.base import utc_now
from app.db.session import get_db
from app.models.conversation import Conversation, Message
from app.models.document import Document
from app.models.user import User
from app.rag.rag_service import run_rag_query
from app.schemas.chat import (
    ChatRequest,
    ChatResponse,
    ConversationDetailOut,
    ConversationOut,
    MessageOut,
)
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy.orm import Session, joinedload

router = APIRouter(tags=["Academic Assistant"])


@router.post("/chat", response_model=ChatResponse)
@limiter.limit("30/minute")
def chat_with_assistant(
    request: Request,
    payload: ChatRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ChatResponse:
    """Ask an academic question grounded in the student's uploaded documents."""
    question = payload.question.strip()
    if not question:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Question cannot be empty")

    # Validate optional document_ids belong strictly to current_user
    if payload.document_ids:
        owned_count = (
            db.query(Document)
            .filter(
                Document.user_id == current_user.id,
                Document.id.in_(payload.document_ids),
            )
            .count()
        )
        if owned_count != len(set(payload.document_ids)):
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="One or more selected documents were not found",
            )

    if payload.conversation_id:
        conversation = (
            db.query(Conversation)
            .options(joinedload(Conversation.messages))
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
        title = question[:70] + ("..." if len(question) > 70 else "")
        conversation = Conversation(
            user_id=current_user.id,
            title=title,
            agent_mode=payload.agent_mode,
        )
        db.add(conversation)
        db.flush()

    history = [
        {"role": m.role, "content": m.content}
        for m in (conversation.messages if payload.conversation_id else [])
    ]

    user_msg = Message(
        conversation_id=conversation.id,
        role="user",
        content=question,
        citations=[],
    )
    db.add(user_msg)
    db.flush()

    rag_result = run_rag_query(
        user_id=current_user.id,
        question=question,
        history=history,
        document_ids=payload.document_ids,
        top_k=payload.top_k,
        min_score=payload.min_score,
    )

    assistant_msg = Message(
        conversation_id=conversation.id,
        role="assistant",
        content=rag_result["answer"],
        agent_name="Academic Tutor Agent",
        citations=rag_result["citations"],
        trace={
            "grounded": rag_result["grounded"],
            "llm_mode": rag_result["llm_mode"],
            "citations_count": len(rag_result["citations"]),
            "retrieval_debug": rag_result.get("retrieval_debug", {}),
        },
    )
    db.add(assistant_msg)
    conversation.updated_at = utc_now()
    db.commit()
    db.refresh(user_msg)
    db.refresh(assistant_msg)

    return ChatResponse(
        conversation_id=conversation.id,
        conversation_title=conversation.title,
        user_message=MessageOut.model_validate(user_msg),
        assistant_message=MessageOut.model_validate(assistant_msg),
        citations=assistant_msg.citations,
        grounded=rag_result["grounded"],
        llm_mode=rag_result["llm_mode"],
        retrieval_debug=rag_result.get("retrieval_debug"),
    )


@router.get("/conversations", response_model=list[ConversationOut])
def list_conversations(
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[ConversationOut]:
    convs = (
        db.query(Conversation)
        .filter(Conversation.user_id == current_user.id)
        .order_by(Conversation.updated_at.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )
    return [ConversationOut.model_validate(c) for c in convs]


@router.get("/conversations/{conversation_id}", response_model=ConversationDetailOut)
def get_conversation(
    conversation_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ConversationDetailOut:
    conv = (
        db.query(Conversation)
        .options(joinedload(Conversation.messages))
        .filter(
            Conversation.id == conversation_id,
            Conversation.user_id == current_user.id,
        )
        .first()
    )
    if not conv:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found")
    return ConversationDetailOut.model_validate(conv)


@router.delete("/conversations/{conversation_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_conversation(
    conversation_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    conv = (
        db.query(Conversation)
        .filter(
            Conversation.id == conversation_id,
            Conversation.user_id == current_user.id,
        )
        .first()
    )
    if not conv:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found")
    db.delete(conv)
    db.commit()
