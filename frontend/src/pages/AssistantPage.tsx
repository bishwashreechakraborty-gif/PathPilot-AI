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
import { useToast } from '../context/ToastContext';
import type {
  ChatMessage,
  Conversation,
  DocumentItem,
} from '../types';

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
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[calc(100vh-9rem)] min-h-[580px]">
      {/* Sidebar: Conversations & Document Scope */}
      <div className="lg:col-span-4 xl:col-span-3 glass-card p-4 flex flex-col gap-4 overflow-hidden">
        <button onClick={startNewChat} className="btn-primary w-full justify-center">
          <MessageSquarePlus className="h-4 w-4" />
          New Study Session
        </button>

        <div>
          <label htmlFor="workflow-mode-select" className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
            Workflow Mode
          </label>
          <select
            id="workflow-mode-select"
            value={mode}
            onChange={(e) => setMode(e.target.value as Mode)}
            className="input-field text-xs"
          >
            <option value="rag_chat">RAG Academic Tutor (Direct)</option>
            <option value="auto">LangGraph Coordinator (Auto-Route)</option>
            <option value="skill_analysis">Skill Analysis Agent</option>
            <option value="career_planning">Career Planning Agent</option>
            <option value="quiz_agent">Quiz Generator Agent</option>
            <option value="progress_monitoring">Progress Monitoring Agent</option>
          </select>
        </div>

        <div className="flex-1 overflow-y-auto space-y-4 pr-1">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
              Saved Conversations ({conversations.length})
            </p>
            {conversations.length === 0 ? (
              <p className="text-xs text-slate-400">No conversations yet.</p>
            ) : (
              <div className="space-y-1.5">
                {conversations.map((c) => (
                  <div
                    key={c.id}
                    onClick={() => void selectConversation(c.id)}
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs cursor-pointer transition ${
                      activeConvId === c.id
                        ? 'bg-brand-purple/15 text-brand-purple dark:text-blue-300 border border-brand-purple/30'
                        : 'hover:bg-slate-100 dark:hover:bg-navy-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <span className="truncate">{c.title}</span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteTarget(c);
                      }}
                      className="text-slate-400 hover:text-rose-500 shrink-0"
                      aria-label={`Delete conversation ${c.title}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
              Scope to PDFs ({selectedDocIds.length || 'All'})
            </p>
            {documents.length === 0 ? (
              <p className="text-xs text-slate-400">Upload PDFs in Documents to enable grounded RAG.</p>
            ) : (
              <div className="space-y-1.5">
                {documents.map((d) => (
                  <label
                    key={d.id}
                    className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selectedDocIds.includes(d.id)}
                      onChange={() => toggleDocFilter(d.id)}
                      className="rounded accent-brand-purple"
                    />
                    <span className="truncate">{d.filename}</span>
                  </label>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Chat Area */}
      <div className="lg:col-span-8 xl:col-span-9 glass-card flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Bot className="h-5 w-5 text-brand-purple" />
            <div>
              <h1 className="text-sm font-bold">
                {mode === 'rag_chat' ? 'RAG Academic Assistant' : 'LangGraph Multi-Agent Hub'}
              </h1>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Persistent conversations • Grounded PDF citations • Deterministic ML/Career agents
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowDebug((v) => !v)}
            className="btn-secondary py-1.5 px-3 text-[11px]"
          >
            {showDebug ? 'Hide Retrieval Debug' : 'Retrieval Debug'}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto">
              <div className="h-14 w-14 rounded-2xl bg-brand-purple/15 text-brand-purple flex items-center justify-center mb-4">
                <Sparkles className="h-7 w-7" />
              </div>
              <h2 className="text-lg font-semibold">Ask your academic or career mentor</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                Ask questions grounded in your uploaded PDFs, or select LangGraph Coordinator to route across Skill Analysis, Career Planning, Quiz Generation, and Progress Monitoring agents.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {[
                  'Summarize the key concepts from my notes',
                  'Analyze my skill gaps for my target career',
                  'What should I study this week?',
                ].map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => setInput(prompt)}
                    className="text-xs px-3 py-1.5 rounded-full border border-slate-200 dark:border-slate-700 hover:border-brand-purple transition"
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
              llm_mode?: string;
              retrieval_debug?: Record<string, unknown>;
              workflow_trace?: Array<{ agent: string; status: string; latency_ms?: number }>;
            };
            return (
              <div
                key={m.id}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${
                    m.role === 'user'
                      ? 'bg-gradient-to-r from-brand-purple to-brand-blue text-white'
                      : 'bg-slate-100 dark:bg-navy-800 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {m.role === 'assistant' && (
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                      {m.agent_name && (
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-brand-purple dark:text-blue-400">
                          <Cpu className="h-3.5 w-3.5" />
                          {m.agent_name}
                        </span>
                      )}
                      {typeof traceObj.grounded === 'boolean' && (
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full ${
                            traceObj.grounded
                              ? 'bg-emerald-500/15 text-emerald-500'
                              : 'bg-amber-500/15 text-amber-500'
                          }`}
                        >
                          <ShieldCheck className="h-3 w-3" />
                          {traceObj.grounded ? 'Grounded in PDFs' : 'Insufficient Context'}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="whitespace-pre-wrap leading-relaxed">{m.content}</div>

                  {m.citations && m.citations.length > 0 && (
                    <div className="mt-3 pt-2.5 border-t border-slate-200 dark:border-slate-700 space-y-1.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1">
                        <BookOpen className="h-3 w-3" /> Sources Cited
                      </p>
                      {m.citations.map((c, idx) => (
                        <div
                          key={idx}
                          className="text-xs p-2 rounded-lg bg-white/80 dark:bg-navy-900/70 border border-slate-200/70 dark:border-slate-700"
                        >
                          <div className="font-semibold text-brand-purple dark:text-blue-400">
                            {c.filename} — Page {c.page_number} (Score {c.score.toFixed(2)})
                          </div>
                          <p className="text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                            {c.snippet}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {Array.isArray(traceObj.workflow_trace) && (
                    <div className="mt-2 pt-2 border-t border-slate-200 dark:border-slate-700 flex flex-wrap gap-1.5">
                      {traceObj.workflow_trace.map((step, i) => (
                        <span
                          key={i}
                          className="text-[10px] px-2 py-0.5 rounded-full bg-brand-purple/10 text-brand-purple dark:text-purple-300"
                        >
                          {step.agent}: {step.status}
                          {step.latency_ms !== undefined ? ` (${step.latency_ms}ms)` : ''}
                        </span>
                      ))}
                    </div>
                  )}

                  {showDebug && traceObj.retrieval_debug && (
                    <pre className="mt-2 p-2 rounded-lg bg-slate-900/90 text-slate-200 text-[10px] overflow-x-auto">
                      {JSON.stringify(traceObj.retrieval_debug, null, 2)}
                    </pre>
                  )}

                  <div className="mt-1.5 text-[10px] opacity-60 text-right">
                    {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {error && (
          <div className="mx-5 mb-2 px-3.5 py-2 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500">
            {error}
          </div>
        )}

        <form
          onSubmit={handleSend}
          className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center gap-3"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              mode === 'rag_chat'
                ? 'Ask a question about your uploaded study PDFs...'
                : 'Send an instruction to the LangGraph Multi-Agent team...'
            }
            className="input-field flex-1"
          />
          <button type="submit" disabled={sending || !input.trim()} className="btn-primary px-5">
            <Send className="h-4 w-4" />
            {sending ? 'Thinking...' : 'Send'}
          </button>
        </form>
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
