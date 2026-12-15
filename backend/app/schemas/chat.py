"""Pydantic schemas for RAG Academic Assistant and conversations."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class CitationOut(BaseModel):
    document_id: str
    filename: str
    page_number: int
    snippet: str
    score: float


class ChatRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=4000)
    conversation_id: str | None = None
    document_ids: list[str] | None = None
    top_k: int | None = Field(default=None, ge=1, le=15)
    min_score: float | None = Field(default=None, ge=0.0, le=1.0)
    agent_mode: str = Field(default="academic_tutor", max_length=50)


class MessageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    conversation_id: str
    role: str
    content: str
    agent_name: str | None = None
    citations: list[CitationOut] = []
    trace: dict | None = None
    created_at: datetime


class ConversationOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    title: str
    agent_mode: str
    created_at: datetime
    updated_at: datetime


class ConversationDetailOut(ConversationOut):
    messages: list[MessageOut] = []


class ChatResponse(BaseModel):
    conversation_id: str
    conversation_title: str
    user_message: MessageOut
    assistant_message: MessageOut
    citations: list[CitationOut] = []
    grounded: bool
    llm_mode: str
    retrieval_debug: dict | None = None
