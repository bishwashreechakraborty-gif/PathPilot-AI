import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, Clock, GraduationCap, Play, Sparkles, XCircle } from 'lucide-react';
import { api, ApiError } from '../api/client';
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
      showToast(`Quiz graded: ${res.score_percentage}% (${res.correct_count}/${res.total_questions}).`, 'success');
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
      <div>
        <h1 className="text-2xl font-bold">Adaptive Quizzes &amp; Diagnostics</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Generate validated MCQs from your uploaded PDFs or target skills. Results automatically calibrate your ML skill-gap profile.
        </p>
      </div>

      {/* Generator Form */}
      {!activeQuiz && (
        <form onSubmit={handleGenerate} className="glass-card p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="lg:col-span-2">
              <label htmlFor="quiz-topic" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Topic
              </label>
              <input
                id="quiz-topic"
                type="text"
                required
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="input-field"
              />
            </div>

            <div>
              <label htmlFor="quiz-skill" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Link to Skill (Optional)
              </label>
              <select
                id="quiz-skill"
                value={skillId}
                onChange={(e) => {
                  const id = e.target.value;
                  setSkillId(id);
                  const found = skills.find((s) => s.id === id);
                  if (found) setTopic(found.name);
                }}
                className="input-field"
              >
                <option value="">Auto-detect from topic</option>
                {skills.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="quiz-doc" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Source PDF (Optional)
              </label>
              <select
                id="quiz-doc"
                value={documentId}
                onChange={(e) => setDocumentId(e.target.value)}
                className="input-field"
              >
                <option value="">General CSE Knowledge</option>
                {documents.map((d) => (
                  <option key={d.id} value={d.id}>{d.filename}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="quiz-diff" className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                Difficulty &amp; Count
              </label>
              <div className="flex gap-2">
                <select
                  id="quiz-diff"
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as typeof difficulty)}
                  className="input-field"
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
                  className="input-field w-20"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button type="submit" disabled={loading} className="btn-primary">
              <Play className="h-4 w-4" />
              {loading ? 'Generating Quiz...' : 'Generate Quiz'}
            </button>
          </div>
        </form>
      )}

      {error && (
        <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-500">
          {error}
        </div>
      )}

      {/* Active Quiz Taker */}
      {activeQuiz && (
        <div className="glass-card p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold">{activeQuiz.title}</h2>
                {activeQuiz.generation_mode && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-brand-purple/15 text-brand-purple dark:text-purple-300">
                    <Sparkles className="h-3 w-3" />
                    {activeQuiz.generation_mode === 'gemini_live' ? 'Gemini Live' : 'Local Fallback'}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {activeQuiz.question_count} Questions • {Object.keys(answers).length} answered
              </p>
            </div>
            <button onClick={() => setActiveQuiz(null)} className="btn-secondary text-xs">
              Cancel
            </button>
          </div>

          <div className="space-y-6">
            {activeQuiz.questions.map((q, idx) => (
              <div key={q.id} className="p-4 rounded-xl bg-slate-50 dark:bg-navy-800/50 border border-slate-200 dark:border-slate-800">
                <p className="font-medium text-sm mb-3">
                  <span className="text-brand-purple font-bold mr-2">Q{idx + 1}.</span>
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
                        className={`text-left px-3.5 py-2.5 rounded-xl border text-xs transition ${
                          selected
                            ? 'border-brand-purple bg-brand-purple/15 text-brand-purple dark:text-blue-300 font-semibold'
                            : 'border-slate-200 dark:border-slate-700 hover:border-slate-400'
                        }`}
                      >
                        {String.fromCharCode(65 + optIdx)}. {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end">
            <button onClick={() => void handleSubmitQuiz()} disabled={loading} className="btn-primary px-6">
              <CheckCircle2 className="h-4 w-4" />
              {loading ? 'Evaluating...' : 'Submit Assessment'}
            </button>
          </div>
        </div>
      )}

      {/* Results & Explanations */}
      {result && (
        <div className="glass-card p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-brand-purple to-brand-blue text-white flex items-center justify-center">
                <Award className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-xl font-bold">Score: {result.score_percentage}%</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {result.correct_count} of {result.total_questions} correct • Skill proficiency &amp; recommendations updated
                </p>
                {result.topic_feedback && (
                  <p className="text-xs font-medium text-brand-purple dark:text-blue-400 mt-1">
                    {result.topic_feedback}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Topic Breakdown */}
          {Object.keys(result.topic_breakdown).length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {Object.entries(result.topic_breakdown).map(([tag, stats]) => (
                <div key={tag} className="p-3 rounded-xl bg-slate-100/70 dark:bg-navy-800/60 text-xs">
                  <div className="flex justify-between font-medium mb-1">
                    <span className="truncate pr-2">{tag}</span>
                    <span>{stats.accuracy}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-200 dark:bg-navy-900 overflow-hidden">
                    <div
                      className="h-full bg-brand-purple rounded-full"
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
                className={`p-4 rounded-xl border ${
                  r.is_correct
                    ? 'border-emerald-500/30 bg-emerald-500/5'
                    : 'border-rose-500/30 bg-rose-500/5'
                }`}
              >
                <div className="flex items-start gap-2">
                  {r.is_correct ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 mt-0.5 shrink-0" />
                  ) : (
                    <XCircle className="h-4 w-4 text-rose-500 mt-0.5 shrink-0" />
                  )}
                  <div className="text-xs space-y-1">
                    <p className="font-semibold text-sm">Q{i + 1}. {r.prompt}</p>
                    <p className="text-slate-600 dark:text-slate-300">
                      Correct Answer: <strong>{r.options[r.correct_index]}</strong>
                    </p>
                    <p className="text-slate-500 dark:text-slate-400">{r.explanation}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Attempt History */}
      <div className="glass-card p-6">
        <h2 className="font-semibold text-base mb-4 flex items-center gap-2">
          <Clock className="h-4 w-4 text-brand-purple" />
          Previous Assessment Attempts ({history.length})
        </h2>
        {history.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No completed quizzes yet. Generate your first diagnostic quiz above!
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {history.map((h) => (
              <div
                key={h.attempt_id}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <GraduationCap className="h-4 w-4 text-brand-blue" />
                    <span className="font-semibold text-sm">{h.quiz_title}</span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {h.correct_count}/{h.total_questions} correct • {new Date(h.submitted_at).toLocaleDateString()}
                  </p>
                </div>
                <span className="text-base font-bold text-brand-purple dark:text-blue-400">
                  {h.score_percentage}%
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
