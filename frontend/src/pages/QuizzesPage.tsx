import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, Clock, GraduationCap, Play, XCircle } from 'lucide-react';
import { api, ApiError } from '../api/client';
import { Badge, EmptyState, PageHeader } from '../components/ui';
import { useToast } from '../context/ToastContext';
import type {
  DocumentItem,
  QuizDetail,
  QuizHistoryItem,
  QuizSubmitResult,
  SkillItem,
} from '../types';

export function QuizzesPage() {
  const { showToast } = useToast();
  const [skills, setSkills] = useState<SkillItem[]>([]);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [history, setHistory] = useState<QuizHistoryItem[]>([]);
  const [topic, setTopic] = useState('Data Structures & Algorithms');
  const [skillId, setSkillId] = useState('');
  const [documentId, setDocumentId] = useState('');
  const [difficulty, setDifficulty] = useState<'beginner' | 'intermediate' | 'advanced'>('intermediate');
  const [numQuestions, setNumQuestions] = useState(5);

  const [activeQuiz, setActiveQuiz] = useState<QuizDetail | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<QuizSubmitResult | null>(null);
  const [startedAt, setStartedAt] = useState<number>(Date.now());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    try {
      const [sk, docs, hist] = await Promise.all([
        api.get<SkillItem[]>('/skills'),
        api.get<DocumentItem[]>('/documents'),
        api.get<QuizHistoryItem[]>('/quizzes/history'),
      ]);
      setSkills(sk);
      setDocuments(docs);
      setHistory(hist);
    } catch {
      // handled gracefully
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);
    setAnswers({});
    try {
      const quiz = await api.post<QuizDetail>('/quizzes/generate', {
        topic,
        skill_id: skillId || null,
        document_id: documentId || null,
        difficulty,
        num_questions: numQuestions,
      });
      setActiveQuiz(quiz);
      setStartedAt(Date.now());
      showToast(`Generated ${quiz.question_count} questions on "${quiz.topic}".`, 'success');
    } catch (err) {
      const msg = err instanceof ApiError ? err.detail : 'Quiz generation failed';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitQuiz = async () => {
    if (!activeQuiz) return;
    setLoading(true);
    setError(null);
    const elapsed = Math.max(5, Math.round((Date.now() - startedAt) / 1000));
    try {
      const res = await api.post<QuizSubmitResult>(`/quizzes/${activeQuiz.id}/submit`, {
        answers,
        time_taken_seconds: elapsed,
      });
      setResult(res);
      setActiveQuiz(null);
      showToast(
        `Quiz graded: ${res.score_percentage}% (${res.correct_count}/${res.total_questions}).`,
        'success'
      );
      await loadData();
    } catch (err) {
      const msg = err instanceof ApiError ? err.detail : 'Quiz submission failed';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Study & Practice"
        title="Adaptive Quizzes & Diagnostics"
        description="Generate validated MCQs from your uploaded PDFs or target skills. Graded attempts automatically calibrate your proficiency and refresh recommendations."
      />

      {!activeQuiz && (
        <form onSubmit={handleGenerate} className="pp-card p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="lg:col-span-2">
              <label htmlFor="quiz-topic" className="pp-label">Topic</label>
              <input
                id="quiz-topic"
                type="text"
                required
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="pp-input"
              />
            </div>

            <div>
              <label htmlFor="quiz-skill" className="pp-label">Link to Skill (Optional)</label>
              <select
                id="quiz-skill"
                value={skillId}
                onChange={(e) => {
                  const id = e.target.value;
                  setSkillId(id);
                  const found = skills.find((s) => s.id === id);
                  if (found) setTopic(found.name);
                }}
                className="pp-input"
              >
                <option value="">Auto-detect from topic</option>
                {skills.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="quiz-doc" className="pp-label">Source PDF (Optional)</label>
              <select
                id="quiz-doc"
                value={documentId}
                onChange={(e) => setDocumentId(e.target.value)}
                className="pp-input"
              >
                <option value="">General CSE Knowledge</option>
                {documents.map((d) => (
                  <option key={d.id} value={d.id}>{d.filename}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="quiz-diff" className="pp-label">Difficulty &amp; Count</label>
              <div className="flex gap-2">
                <select
                  id="quiz-diff"
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as typeof difficulty)}
                  className="pp-input"
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
                <input
                  type="number"
                  aria-label="Number of questions"
                  min={3}
                  max={15}
                  value={numQuestions}
                  onChange={(e) => setNumQuestions(Number(e.target.value))}
                  className="pp-input w-20"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button type="submit" disabled={loading} className="pp-btn-primary">
              <Play className="h-4 w-4" />
              {loading ? 'Generating Quiz...' : 'Generate Quiz'}
            </button>
          </div>
        </form>
      )}

      {error && (
        <div role="alert" className="pp-alert-error">
          {error}
        </div>
      )}

      {/* Active Quiz Taker */}
      {activeQuiz && (
        <section className="pp-card p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-semibold text-ink">{activeQuiz.title}</h2>
                {activeQuiz.generation_mode && (
                  <Badge tone={activeQuiz.generation_mode === 'gemini_live' ? 'success' : 'neutral'}>
                    {activeQuiz.generation_mode === 'gemini_live' ? 'Gemini Live' : 'Local Fallback'}
                  </Badge>
                )}
              </div>
              <p className="text-xs text-ink-muted tabular-nums">
                {Object.keys(answers).length} of {activeQuiz.question_count} questions answered
              </p>
            </div>
            <button type="button" onClick={() => setActiveQuiz(null)} className="pp-btn-secondary text-xs">
              Cancel
            </button>
          </div>

          <div className="space-y-5">
            {activeQuiz.questions.map((q, idx) => (
              <div key={q.id} className="p-4 rounded-lg bg-subtle/40 border border-line space-y-3">
                <p className="font-medium text-sm text-ink">
                  <span className="font-mono text-accent-text mr-2">Q{idx + 1}.</span>
                  {q.prompt}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {q.options.map((opt, optIdx) => {
                    const selected = answers[q.id] === optIdx;
                    return (
                      <button
                        type="button"
                        key={optIdx}
                        onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                        className={`text-left px-3.5 py-2.5 rounded-lg border text-xs transition-colors ${
                          selected
                            ? 'border-accent bg-accent-soft text-accent-text font-semibold'
                            : 'border-line bg-surface text-ink hover:border-line-strong'
                        }`}
                      >
                        <span className="font-mono mr-1.5">{String.fromCharCode(65 + optIdx)}.</span>
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end pt-2">
            <button onClick={() => void handleSubmitQuiz()} disabled={loading} className="pp-btn-primary px-6">
              <CheckCircle2 className="h-4 w-4" />
              {loading ? 'Evaluating...' : 'Submit Assessment'}
            </button>
          </div>
        </section>
      )}

      {/* Results & Explanations */}
      {result && (
        <section className="pp-card p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-line pb-4">
            <div className="flex items-start gap-3.5">
              <div className="h-11 w-11 rounded-lg bg-accent-soft border border-accent/20 text-accent-text flex items-center justify-center shrink-0">
                <Award className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h2 className="text-xl font-semibold text-ink tabular-nums">
                  Score: {result.score_percentage}%
                </h2>
                <p className="text-xs text-ink-muted">
                  {result.correct_count} of {result.total_questions} correct · Skill proficiency &amp; recommendations updated
                </p>
                {result.topic_feedback && (
                  <p className="text-xs font-medium text-accent-text">{result.topic_feedback}</p>
                )}
              </div>
            </div>
          </div>

          {Object.keys(result.topic_breakdown).length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {Object.entries(result.topic_breakdown).map(([tag, stats]) => (
                <div key={tag} className="p-3 rounded-lg bg-subtle/50 border border-line text-xs">
                  <div className="flex justify-between font-medium mb-1.5">
                    <span className="truncate pr-2 text-ink">{tag}</span>
                    <span className="font-mono tabular-nums text-accent-text">{stats.accuracy}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-subtle overflow-hidden">
                    <div
                      className="h-full bg-accent rounded-full"
                      style={{ width: `${stats.accuracy}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="space-y-3">
            {result.review.map((r, i) => (
              <div
                key={r.question_id}
                className={`p-4 rounded-lg border ${
                  r.is_correct
                    ? 'border-status-success-border bg-status-success-bg'
                    : 'border-status-danger-border bg-status-danger-bg'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {r.is_correct ? (
                    <CheckCircle2 className="h-4 w-4 text-status-success mt-0.5 shrink-0" />
                  ) : (
                    <XCircle className="h-4 w-4 text-status-danger mt-0.5 shrink-0" />
                  )}
                  <div className="text-xs space-y-1">
                    <p className="font-semibold text-sm text-ink">
                      Q{i + 1}. {r.prompt}
                    </p>
                    <p className="text-ink-muted">
                      Correct Answer: <strong className="text-ink">{r.options[r.correct_index]}</strong>
                    </p>
                    <p className="text-ink-muted leading-relaxed">{r.explanation}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Attempt History */}
      <section className="pp-card p-6 space-y-4">
        <h2 className="text-base font-semibold text-ink flex items-center gap-2">
          <Clock className="h-4 w-4 text-accent-text" />
          Previous Assessment Attempts ({history.length})
        </h2>
        {history.length === 0 ? (
          <EmptyState
            icon={GraduationCap}
            title="No completed quizzes yet"
            description="Generate a diagnostic quiz above to measure your topic accuracy and calibrate your skill profile."
          />
        ) : (
          <div className="divide-y divide-line">
            {history.map((h) => (
              <div
                key={h.attempt_id}
                className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-8 w-8 rounded-lg bg-subtle border border-line text-accent-text flex items-center justify-center shrink-0">
                    <GraduationCap className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-sm text-ink truncate">{h.quiz_title}</p>
                    <p className="text-xs text-ink-faint">
                      {h.correct_count}/{h.total_questions} correct ·{' '}
                      {new Date(h.submitted_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <span className="font-mono text-sm font-semibold text-accent-text tabular-nums shrink-0">
                  {h.score_percentage}%
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
