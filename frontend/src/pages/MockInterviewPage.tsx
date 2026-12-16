import { FormEvent, useEffect, useState } from 'react';
import { CheckCircle2, MessageSquareCode, Play, Send } from 'lucide-react';
import { api, ApiError } from '../api/client';
import { Badge, EmptyState, PageHeader, PageSkeleton } from '../components/ui';
import type { MockInterview } from '../types';

export function MockInterviewPage() {
  const [interviews, setInterviews] = useState<MockInterview[]>([]);
  const [active, setActive] = useState<MockInterview | null>(null);
  const [roleTitle, setRoleTitle] = useState('Software Engineer');
  const [interviewType, setInterviewType] = useState<'technical' | 'hr' | 'mixed'>('mixed');
  const [difficulty, setDifficulty] = useState<'beginner' | 'intermediate' | 'advanced'>('intermediate');
  const [numQuestions, setNumQuestions] = useState(4);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [answeringTurnId, setAnsweringTurnId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<MockInterview[]>('/interviews')
      .then((list) => {
        setInterviews(list);
        if (list.length > 0) setActive(list[0]);
      })
      .catch((err) => setError(err instanceof ApiError ? err.detail : 'Failed to load interview history'))
      .finally(() => setLoading(false));
  }, []);

  const handleStart = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setStarting(true);
    try {
      const created = await api.post<MockInterview>('/interviews/start', {
        role_title: roleTitle,
        interview_type: interviewType,
        difficulty,
        num_questions: numQuestions,
      });
      setInterviews((prev) => [created, ...prev]);
      setActive(created);
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Could not start mock interview');
    } finally {
      setStarting(false);
    }
  };

  const handleAnswerTurn = async (interviewId: string, turnId: string) => {
    const answer = (answers[turnId] || '').trim();
    if (answer.length < 5) {
      setError('Please enter an answer of at least 5 characters.');
      return;
    }
    setError(null);
    setAnsweringTurnId(turnId);
    try {
      const updated = await api.post<MockInterview>(
        `/interviews/${interviewId}/turns/${turnId}/answer`,
        { answer }
      );
      setActive(updated);
      setInterviews((prev) => prev.map((i) => (i.id === updated.id ? updated : i)));
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Failed to evaluate answer');
    } finally {
      setAnsweringTurnId(null);
    }
  };

  if (loading) return <PageSkeleton rows={3} />;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="AI Mock Interview Studio"
        title="Role-Specific Technical & Behavioral Interviews"
        description="Practice technical and HR questions tailored to your target role, graded against explicit rubrics with feedback and persisted history."
      />

      {error && <div className="pp-alert-error">{error}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="space-y-4">
          <form onSubmit={handleStart} className="pp-card p-5 space-y-3.5">
            <h2 className="text-sm font-semibold text-ink">Start New Interview Session</h2>
            <div>
              <label htmlFor="role-title" className="block text-xs font-medium text-ink mb-1">
                Target Role
              </label>
              <input
                id="role-title"
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
                className="pp-input text-xs"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="int-type" className="block text-xs font-medium text-ink mb-1">
                  Format
                </label>
                <select
                  id="int-type"
                  value={interviewType}
                  onChange={(e) => setInterviewType(e.target.value as 'technical' | 'hr' | 'mixed')}
                  className="pp-input text-xs"
                >
                  <option value="mixed">Mixed (Tech + HR)</option>
                  <option value="technical">Technical</option>
                  <option value="hr">Behavioral / HR</option>
                </select>
              </div>
              <div>
                <label htmlFor="int-diff" className="block text-xs font-medium text-ink mb-1">
                  Difficulty
                </label>
                <select
                  id="int-diff"
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as 'beginner' | 'intermediate' | 'advanced')}
                  className="pp-input text-xs"
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="int-count" className="block text-xs font-medium text-ink mb-1">
                Questions ({numQuestions})
              </label>
              <input
                id="int-count"
                type="range"
                min={2}
                max={6}
                value={numQuestions}
                onChange={(e) => setNumQuestions(Number(e.target.value))}
                className="w-full accent-accent"
              />
            </div>

            <button type="submit" disabled={starting} className="pp-btn-primary w-full text-xs">
              <Play className="h-3.5 w-3.5" />
              {starting ? 'Preparing Questions...' : 'Start Interview'}
            </button>
          </form>

          {interviews.length > 0 && (
            <div className="pp-card p-4 space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-faint">
                Interview History ({interviews.length})
              </p>
              <div className="space-y-1.5 max-h-64 overflow-y-auto">
                {interviews.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActive(item)}
                    className={`w-full text-left rounded-lg border px-3 py-2 text-xs transition-colors ${
                      active?.id === item.id
                        ? 'bg-accent-soft border-accent/30 text-ink'
                        : 'bg-subtle border-line text-ink-muted hover:text-ink'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium truncate">{item.role_title}</span>
                      <Badge tone={item.status === 'completed' ? 'success' : 'warning'}>
                        {item.overall_score !== null ? `${item.overall_score.toFixed(0)}%` : 'Active'}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-ink-faint mt-0.5 capitalize">
                      {item.interview_type} • {item.difficulty}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-2 space-y-4">
          {!active ? (
            <EmptyState
              icon={MessageSquareCode}
              title="No mock interview started"
              description="Configure a role, difficulty, and format on the left to start an evaluated technical or HR interview session."
            />
          ) : (
            <>
              <div className="pp-card p-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-ink">{active.role_title}</h2>
                  <p className="text-xs text-ink-muted capitalize">
                    {active.interview_type} interview • {active.difficulty} • {active.turns.length} questions
                  </p>
                </div>
                <Badge tone={active.status === 'completed' ? 'success' : 'accent'}>
                  {active.status === 'completed'
                    ? `Completed (${active.overall_score?.toFixed(1) ?? 0}%)`
                    : 'In Progress'}
                </Badge>
              </div>

              {active.turns.map((turn, idx) => (
                <div key={turn.id} className="pp-card p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge tone="neutral">Q{idx + 1}</Badge>
                        <Badge tone="accent">{turn.category}</Badge>
                      </div>
                      <p className="text-sm font-medium text-ink pt-1">{turn.question}</p>
                    </div>
                    {turn.score !== null && (
                      <Badge tone={turn.score >= 70 ? 'success' : 'warning'}>
                        {turn.score.toFixed(1)} / 100
                      </Badge>
                    )}
                  </div>

                  <div className="text-[11px] text-ink-muted bg-subtle border border-line rounded-lg px-3 py-2">
                    <strong className="text-ink">Evaluation Rubric:</strong>{' '}
                    {turn.evaluation_rubric.join(' • ')}
                  </div>

                  {turn.student_answer ? (
                    <div className="space-y-2.5 pt-1">
                      <div className="rounded-lg border border-line bg-surface p-3 text-xs text-ink">
                        <p className="font-semibold text-[11px] uppercase tracking-wider text-ink-faint mb-1">
                          Your Answer
                        </p>
                        {turn.student_answer}
                      </div>
                      {turn.feedback && (
                        <div className="rounded-lg border border-status-success-border bg-status-success-bg p-3 text-xs space-y-1.5">
                          <p className="font-semibold text-status-success flex items-center gap-1.5">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Rubric Feedback
                          </p>
                          <p className="text-ink leading-relaxed">{turn.feedback}</p>
                          {turn.improvement_suggestions.length > 0 && (
                            <ul className="list-disc pl-4 text-ink-muted space-y-0.5 pt-1">
                              {turn.improvement_suggestions.map((s, si) => (
                                <li key={si}>{s}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <textarea
                        rows={4}
                        value={answers[turn.id] || ''}
                        onChange={(e) =>
                          setAnswers((prev) => ({ ...prev, [turn.id]: e.target.value }))
                        }
                        placeholder="Structure your answer clearly (context, technical approach, tradeoffs, measurable result)..."
                        className="pp-input text-xs leading-relaxed"
                      />
                      <button
                        type="button"
                        disabled={answeringTurnId === turn.id}
                        onClick={() => void handleAnswerTurn(active.id, turn.id)}
                        className="pp-btn-primary text-xs"
                      >
                        <Send className="h-3.5 w-3.5" />
                        {answeringTurnId === turn.id ? 'Evaluating...' : 'Submit Answer'}
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
