import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Bot,
  Cpu,
  MessageSquarePlus,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { api, ApiError } from '../api/client';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Badge, PageHeader } from '../components/ui';
import { useToast } from '../context/ToastContext';
import type { ChatMessage, Conversation, DocumentItem } from '../types';

type Mode =
  | 'rag_chat'
  | 'auto'
  | 'skill_analysis'
  | 'career_planning'
  | 'quiz_agent'
  | 'progress_monitoring';

interface AgentRunResult {
  conversation_id: string;
  conversation_title: string;
  user_message: ChatMessage;
  assistant_message: ChatMessage;
  selected_agent: string;
  routing_method: string;
  answer: string;
  citations: ChatMessage['citations'];
  structured_data: Record<string, unknown>;
  trace: Array<{ agent: string; status: string; latency_ms?: number }>;
  llm_mode: string;
}

function renderInlineFormatting(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-ink">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-subtle border border-line font-mono text-[12px]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function FormattedMessage({ content, isUser }: { content: string; isUser: boolean }) {
  if (isUser) {
    return <div className="whitespace-pre-wrap leading-relaxed">{content}</div>;
  }
  const lines = content.split('\n');
  return (
    <div className="space-y-1.5 leading-relaxed">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} className="h-1.5" />;
        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
          return (
            <div key={i} className="flex items-start gap-2 pl-1">
              <span className="text-accent mt-1.5 h-1.5 w-1.5 rounded-full bg-accent shrink-0" />
              <span>{renderInlineFormatting(trimmed.slice(2))}</span>
            </div>
          );
        }
        return <p key={i}>{renderInlineFormatting(line)}</p>;
      })}
    </div>
  );
}

export function AssistantPage() {
  const { showToast } = useToast();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [selectedDocIds, setSelectedDocIds] = useState<string[]>([]);
  const [mode, setMode] = useState<Mode>('rag_chat');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showDebug, setShowDebug] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Conversation | null>(null);

  const loadSidebar = async () => {
    try {
      const [convs, docs] = await Promise.all([
        api.get<Conversation[]>('/conversations'),
        api.get<DocumentItem[]>('/documents'),
      ]);
      setConversations(convs);
      setDocuments(docs);
    } catch {
      // handled gracefully
    }
  };

  useEffect(() => {
    void loadSidebar();
  }, []);

  const selectConversation = async (id: string) => {
    setActiveConvId(id);
    setError(null);
    try {
      const detail = await api.get<Conversation>(`/conversations/${id}`);
      setMessages(detail.messages || []);
      if (detail.agent_mode && detail.agent_mode !== 'academic_tutor') {
        setMode(detail.agent_mode as Mode);
      } else {
        setMode('rag_chat');
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Failed to load conversation');
    }
  };

  const startNewChat = () => {
    setActiveConvId(null);
    setMessages([]);
    setError(null);
  };

  const confirmDeleteConv = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteTarget(null);
    try {
      await api.delete(`/conversations/${target.id}`);
      if (activeConvId === target.id) startNewChat();
      showToast('Conversation deleted.', 'info');
      await loadSidebar();
    } catch (err) {
      showToast(err instanceof ApiError ? err.detail : 'Failed to delete conversation', 'error');
    }
  };

  const toggleDocFilter = (docId: string) => {
    setSelectedDocIds((prev) =>
      prev.includes(docId) ? prev.filter((d) => d !== docId) : [...prev, docId]
    );
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || sending) return;
    const question = input.trim();
    setInput('');
    setSending(true);
    setError(null);

    try {
      if (mode === 'rag_chat') {
        const res = await api.post<{
          conversation_id: string;
          user_message: ChatMessage;
          assistant_message: ChatMessage;
        }>('/chat', {
          question,
          conversation_id: activeConvId,
          document_ids: selectedDocIds.length > 0 ? selectedDocIds : null,
        });
        setActiveConvId(res.conversation_id);
        setMessages((prev) => [...prev, res.user_message, res.assistant_message]);
        await loadSidebar();
      } else {
        const res = await api.post<AgentRunResult>('/agents/run', {
          query: question,
          mode,
          conversation_id: activeConvId,
        });
        setActiveConvId(res.conversation_id);
        setMessages((prev) => [...prev, res.user_message, res.assistant_message]);
        await loadSidebar();
      }
    } catch (err) {
      const msg = err instanceof ApiError ? err.detail : 'Failed to send message';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Study & Practice"
        title="AI Academic & Career Assistant"
        description="Ask questions grounded in your uploaded PDFs with page-level citations, or route requests across 6 LangGraph specialist agents."
        actions={
          <button
            type="button"
            onClick={() => setShowDebug((v) => !v)}
            className="pp-btn-secondary py-1.5 px-3 text-xs"
          >
            {showDebug ? 'Hide Retrieval Debug' : 'Retrieval Debug'}
          </button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:h-[calc(100vh-14rem)] lg:min-h-[540px]">
        {/* Left Sidebar: Sessions & Scoped PDFs */}
        <aside className="lg:col-span-4 xl:col-span-3 pp-card p-4 flex flex-col gap-4 overflow-hidden">
          <button onClick={startNewChat} className="pp-btn-primary w-full text-xs">
            <MessageSquarePlus className="h-4 w-4" />
            New Study Session
          </button>

          <div>
            <label htmlFor="workflow-mode-select" className="pp-label">
              Workflow Mode
            </label>
            <select
              id="workflow-mode-select"
              value={mode}
              onChange={(e) => setMode(e.target.value as Mode)}
              className="pp-input text-xs"
            >
              <option value="rag_chat">RAG Academic Tutor (Direct)</option>
              <option value="auto">LangGraph Coordinator (Auto-Route)</option>
              <option value="skill_analysis">Skill Analysis Agent</option>
              <option value="career_planning">Career Planning Agent</option>
              <option value="quiz_agent">Quiz Generator Agent</option>
              <option value="progress_monitoring">Progress Monitoring Agent</option>
            </select>
          </div>

          <div className="flex-1 overflow-y-auto space-y-5 pr-1 max-h-64 lg:max-h-none">
            <div>
              <p className="pp-eyebrow mb-2">History ({conversations.length})</p>
              {conversations.length === 0 ? (
                <p className="text-xs text-ink-faint">No saved sessions yet.</p>
              ) : (
                <div className="space-y-1">
                  {conversations.map((c) => (
                    <div
                      key={c.id}
                      onClick={() => void selectConversation(c.id)}
                      className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs cursor-pointer transition-colors ${
                        activeConvId === c.id
                          ? 'bg-accent-soft text-accent-text font-medium'
                          : 'text-ink-muted hover:bg-subtle hover:text-ink'
                      }`}
                    >
                      <span className="truncate">{c.title}</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteTarget(c);
                        }}
                        className="text-ink-faint hover:text-status-danger shrink-0 p-0.5"
                        aria-label={`Delete conversation ${c.title}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-line">
              <p className="pp-eyebrow mb-2">
                PDF Scope ({selectedDocIds.length || 'All'})
              </p>
              {documents.length === 0 ? (
                <p className="text-xs text-ink-faint">
                  Upload PDFs in Documents to enable grounded RAG.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {documents.map((d) => (
                    <label
                      key={d.id}
                      className="flex items-center gap-2 text-xs text-ink-muted hover:text-ink cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedDocIds.includes(d.id)}
                        onChange={() => toggleDocFilter(d.id)}
                        className="rounded border-line accent-accent"
                      />
                      <span className="truncate">{d.filename}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* Right Chat Thread */}
        <section className="lg:col-span-8 xl:col-span-9 pp-card flex flex-col overflow-hidden min-h-[460px]">
          <div className="px-5 py-3 border-b border-line flex items-center justify-between gap-3 bg-subtle/40">
            <div className="flex items-center gap-2">
              <Bot className="h-4 w-4 text-accent-text" />
              <span className="text-xs font-semibold text-ink">
                {mode === 'rag_chat' ? 'RAG Academic Tutor' : 'LangGraph Multi-Agent Orchestrator'}
              </span>
            </div>
            <Badge tone="neutral">
              {selectedDocIds.length > 0 ? `${selectedDocIds.length} PDF(s) scoped` : 'All uploaded PDFs'}
            </Badge>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto py-8">
                <div className="h-11 w-11 rounded-lg bg-subtle border border-line text-accent-text flex items-center justify-center mb-3">
                  <Sparkles className="h-5 w-5" />
                </div>
                <h2 className="text-base font-semibold text-ink">Start a study or career session</h2>
                <p className="text-xs text-ink-muted mt-1.5 leading-relaxed">
                  Query your lecture PDFs for grounded answers with page citations, or switch Workflow
                  Mode to invoke Skill Analysis, Career Planning, Quiz, or Progress agents.
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {[
                    'Summarize key concepts from my notes',
                    'Analyze my skill gaps for my target career',
                    'What should I study this week?',
                  ].map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => setInput(prompt)}
                      className="text-xs px-3 py-1.5 rounded-lg border border-line bg-surface hover:border-line-strong hover:bg-subtle transition text-ink-muted hover:text-ink"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m) => {
              const traceObj = (m.trace || {}) as {
                grounded?: boolean;
                retrieval_debug?: Record<string, unknown>;
                workflow_trace?: Array<{ agent: string; status: string; latency_ms?: number }>;
              };
              const isUser = m.role === 'user';
              return (
                <div key={m.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[88%] rounded-xl px-4 py-3 text-sm ${
                      isUser
                        ? 'bg-accent text-accent-ink'
                        : 'bg-subtle/60 text-ink border border-line'
                    }`}
                  >
                    {!isUser && (
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                        {m.agent_name && (
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-accent-text">
                            <Cpu className="h-3.5 w-3.5" />
                            {m.agent_name}
                          </span>
                        )}
                        {typeof traceObj.grounded === 'boolean' && (
                          <Badge tone={traceObj.grounded ? 'success' : 'warning'}>
                            <ShieldCheck className="h-3 w-3" />
                            {traceObj.grounded ? 'Grounded in PDFs' : 'Insufficient Context'}
                          </Badge>
                        )}
                      </div>
                    )}

                    <FormattedMessage content={m.content} isUser={isUser} />

                    {m.citations && m.citations.length > 0 && (
                      <div className="mt-3 pt-2.5 border-t border-line space-y-1.5">
                        <p className="pp-eyebrow flex items-center gap-1">
                          <BookOpen className="h-3 w-3" /> Sources Cited
                        </p>
                        {m.citations.map((c, idx) => (
                          <div
                            key={idx}
                            className="text-xs p-2.5 rounded-lg bg-surface border border-line"
                          >
                            <div className="font-medium text-accent-text">
                              {c.filename} · Page {c.page_number}
                              <span className="font-mono text-[11px] text-ink-faint ml-2">
                                score {c.score.toFixed(2)}
                              </span>
                            </div>
                            <p className="text-ink-muted mt-1 line-clamp-2">{c.snippet}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    {Array.isArray(traceObj.workflow_trace) && (
                      <div className="mt-2.5 pt-2 border-t border-line flex flex-wrap gap-1.5">
                        {traceObj.workflow_trace.map((step, i) => (
                          <span
                            key={i}
                            className="font-mono text-[10px] px-2 py-0.5 rounded bg-surface border border-line text-ink-muted"
                          >
                            {step.agent}: {step.status}
                            {step.latency_ms !== undefined ? ` (${step.latency_ms}ms)` : ''}
                          </span>
                        ))}
                      </div>
                    )}

                    {showDebug && traceObj.retrieval_debug && (
                      <pre className="mt-2 p-2.5 rounded-lg bg-surface border border-line text-ink-muted font-mono text-[10px] overflow-x-auto">
                        {JSON.stringify(traceObj.retrieval_debug, null, 2)}
                      </pre>
                    )}

                    <div
                      className={`mt-1.5 text-[10px] text-right ${
                        isUser ? 'text-accent-ink/75' : 'text-ink-faint'
                      }`}
                    >
                      {new Date(m.created_at).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>
                  </div>
                </div>
              );
            })}

            {sending && (
              <div className="flex justify-start">
                <div className="rounded-xl px-4 py-2.5 bg-subtle border border-line text-xs text-ink-muted">
                  Retrieving context and composing response...
                </div>
              </div>
            )}
          </div>

          {error && (
            <div className="mx-5 mb-2 pp-alert-error">
              {error}
            </div>
          )}

          <form
            onSubmit={handleSend}
            className="p-3.5 border-t border-line bg-surface flex items-center gap-2.5"
          >
            <input
              type="text"
              aria-label="Ask a question"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                mode === 'rag_chat'
                  ? 'Ask a question about your uploaded study PDFs...'
                  : 'Send an instruction to the LangGraph multi-agent team...'
              }
              className="pp-input flex-1"
            />
            <button type="submit" disabled={sending || !input.trim()} className="pp-btn-primary px-4">
              <Send className="h-4 w-4" />
              <span>{sending ? 'Sending' : 'Send'}</span>
            </button>
          </form>
        </section>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Conversation?"
        message={`Delete "${deleteTarget?.title}" permanently from your conversation history?`}
        confirmLabel="Delete"
        onConfirm={() => void confirmDeleteConv()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
