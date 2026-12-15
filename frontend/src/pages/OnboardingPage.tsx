import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Compass, Search, Sliders, Sparkles } from 'lucide-react';
import { api, ApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { CareerProfile, SkillItem } from '../types';

export function OnboardingPage() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [careers, setCareers] = useState<CareerProfile[]>([]);
  const [skills, setSkills] = useState<SkillItem[]>([]);
  const [selectedCareerId, setSelectedCareerId] = useState<string>('');
  const [weeklyHours, setWeeklyHours] = useState<number>(12);
  const [learningStyle, setLearningStyle] = useState<string>('balanced');
  const [difficulty, setDifficulty] = useState<string>('intermediate');
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [skillSearch, setSkillSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      api.get<CareerProfile[]>('/careers'),
      api.get<SkillItem[]>('/skills'),
    ])
      .then(([cData, sData]) => {
        setCareers(cData);
        setSkills(sData);
        if (user?.profile?.target_career_id) {
          setSelectedCareerId(user.profile.target_career_id);
        } else if (cData.length > 0) {
          setSelectedCareerId(cData[0].id);
        }
        const initRatings: Record<string, number> = {};
        sData.forEach((s) => {
          initRatings[s.id] = s.self_rating || 40;
        });
        setRatings(initRatings);
      })
      .catch((err) => {
        setError(err instanceof ApiError ? err.detail : 'Failed to load onboarding options');
      });
  }, [user]);

  const categories = ['All', ...Array.from(new Set(skills.map((s) => s.category)))];
  const filteredSkills = skills.filter((s) => {
    const matchesCat = categoryFilter === 'All' || s.category === categoryFilter;
    const matchesSearch =
      !skillSearch.trim() ||
      s.name.toLowerCase().includes(skillSearch.toLowerCase()) ||
      s.category.toLowerCase().includes(skillSearch.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const handleComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await api.put('/profile', {
        target_career_id: selectedCareerId || null,
        weekly_study_hours: weeklyHours,
        learning_style: learningStyle,
        preferred_difficulty: difficulty,
        onboarding_completed: true,
        skill_ratings: Object.entries(ratings).map(([skill_id, self_rating]) => ({
          skill_id,
          self_rating,
        })),
      });
      await api.post('/roadmap', { target_career_id: selectedCareerId || undefined });
      await api.post('/recommendations/refresh');
      await refreshUser();
      showToast('Profile calibrated! Your personalized roadmap is ready.', 'success');
      navigate('/dashboard');
    } catch (err) {
      const msg = err instanceof ApiError ? err.detail : 'Failed to save onboarding preferences';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-navy-950 py-10 px-4">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-brand-purple to-brand-blue flex items-center justify-center text-white shadow-glow">
            <Sparkles className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              Personalize Your PathPilot Profile
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Select your target engineering career and baseline skills to generate your initial ML gap analysis &amp; roadmap.
            </p>
          </div>
        </div>

        {error && (
          <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-4 text-sm text-rose-500">
            {error}
          </div>
        )}

        <form onSubmit={handleComplete} className="space-y-6">
          <div className="glass-card p-6">
            <div className="flex items-center gap-2 mb-4">
              <Compass className="h-5 w-5 text-brand-purple" />
              <h2 className="text-lg font-semibold">1. Select Target Career Goal</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {careers.map((career) => {
                const active = selectedCareerId === career.id;
                return (
                  <button
                    type="button"
                    key={career.id}
                    onClick={() => setSelectedCareerId(career.id)}
                    className={`text-left p-4 rounded-xl border transition ${
                      active
                        ? 'border-brand-purple bg-brand-purple/10 ring-1 ring-brand-purple'
                        : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm">{career.name}</span>
                      {active && <CheckCircle2 className="h-4 w-4 text-brand-purple" />}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 line-clamp-2">
                      {career.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="glass-card p-6">
            <div className="flex items-center gap-2 mb-4">
              <Sliders className="h-5 w-5 text-brand-blue" />
              <h2 className="text-lg font-semibold">2. Study Preferences</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                  Weekly Study Hours ({weeklyHours} hrs/wk)
                </label>
                <input
                  type="range"
                  min={2}
                  max={45}
                  value={weeklyHours}
                  onChange={(e) => setWeeklyHours(Number(e.target.value))}
                  className="w-full accent-brand-purple"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                  Learning Style
                </label>
                <select
                  value={learningStyle}
                  onChange={(e) => setLearningStyle(e.target.value)}
                  className="input-field"
                >
                  <option value="balanced">Balanced</option>
                  <option value="hands_on">Hands-On Projects</option>
                  <option value="visual">Visual &amp; Diagrams</option>
                  <option value="reading">Reading &amp; Docs</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                  Preferred Difficulty
                </label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value)}
                  className="input-field"
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>
            </div>
          </div>

          <div className="glass-card p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold">3. Technical Self-Assessment ({skills.length} Skills)</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Rate your comfort level (0–100). Diagnostic quizzes refine these scores objectively.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={skillSearch}
                    onChange={(e) => setSkillSearch(e.target.value)}
                    placeholder="Filter skills..."
                    className="input-field pl-8 py-1.5 text-xs w-40"
                  />
                </div>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="input-field py-1.5 text-xs w-36"
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-96 overflow-y-auto pr-1">
              {filteredSkills.map((skill) => (
                <div key={skill.id} className="p-3 rounded-xl bg-slate-100/70 dark:bg-navy-800/60">
                  <div className="flex justify-between text-xs font-medium mb-1.5">
                    <span>{skill.name}</span>
                    <span className="text-brand-purple dark:text-blue-400">{ratings[skill.id] ?? 40}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={ratings[skill.id] ?? 40}
                    onChange={(e) =>
                      setRatings((prev) => ({ ...prev, [skill.id]: Number(e.target.value) }))
                    }
                    className="w-full accent-brand-blue"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <button type="submit" disabled={saving} className="btn-primary px-6 py-3">
              {saving ? 'Generating Roadmap...' : 'Launch Dashboard & Roadmap'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
