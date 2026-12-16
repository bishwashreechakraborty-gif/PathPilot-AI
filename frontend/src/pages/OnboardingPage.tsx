import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Moon,
  Route as RouteIcon,
  Search,
  Sliders,
  Sun,
} from 'lucide-react';
import { api, ApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import type { CareerProfile, SkillItem } from '../types';

export function OnboardingPage() {
  const { user, refreshUser } = useAuth();
  const { theme, toggleTheme } = useTheme();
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
    <div className="min-h-screen bg-canvas text-ink">
      <header className="border-b border-line bg-surface">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-7 w-7 rounded-lg bg-accent text-accent-ink flex items-center justify-center">
              <RouteIcon className="h-4 w-4" />
            </div>
            <span className="font-semibold text-sm">PathPilot AI · Setup</span>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className="pp-btn-secondary py-1.5 px-3 text-xs"
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? <Sun className="h-3.5 w-3.5 text-botanical-gold" /> : <Moon className="h-3.5 w-3.5" />}
            <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
          </button>
        </div>
      </header>

      <div className="max-w-4xl mx-auto py-10 px-4 sm:px-6 space-y-6">
        <div className="space-y-1.5">
          <p className="pp-eyebrow text-accent-text">Initial Calibration</p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink">
            Personalize your PathPilot profile
          </h1>
          <p className="text-sm text-ink-muted">
            Select your target engineering role, weekly study availability, and initial skill baseline to build your roadmap.
          </p>
        </div>

        {error && (
          <div role="alert" className="pp-alert-error p-4">
            {error}
          </div>
        )}

        <form onSubmit={handleComplete} className="space-y-6">
          <section className="pp-card p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Compass className="h-4 w-4 text-accent-text" />
              <h2 className="text-base font-semibold">1. Select Target Career Goal</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {careers.map((career) => {
                const active = selectedCareerId === career.id;
                return (
                  <button
                    type="button"
                    key={career.id}
                    onClick={() => setSelectedCareerId(career.id)}
                    className={`text-left p-4 rounded-lg border transition-colors ${
                      active
                        ? 'border-accent bg-accent-soft'
                        : 'border-line bg-surface hover:border-line-strong hover:bg-subtle/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm text-ink">{career.name}</span>
                      {active && <CheckCircle2 className="h-4 w-4 text-accent-text shrink-0" />}
                    </div>
                    <p className="text-xs text-ink-muted mt-1.5 line-clamp-2 leading-relaxed">
                      {career.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="pp-card p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Sliders className="h-4 w-4 text-accent-text" />
              <h2 className="text-base font-semibold">2. Study Preferences</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="onb-hours" className="pp-label">
                  Weekly Study Hours ({weeklyHours} hrs/wk)
                </label>
                <input
                  id="onb-hours"
                  type="range"
                  min={2}
                  max={45}
                  value={weeklyHours}
                  onChange={(e) => setWeeklyHours(Number(e.target.value))}
                  className="w-full accent-accent mt-2"
                />
              </div>
              <div>
                <label htmlFor="onb-style" className="pp-label">Learning Style</label>
                <select
                  id="onb-style"
                  value={learningStyle}
                  onChange={(e) => setLearningStyle(e.target.value)}
                  className="pp-input"
                >
                  <option value="balanced">Balanced</option>
                  <option value="hands_on">Hands-On Projects</option>
                  <option value="visual">Visual &amp; Diagrams</option>
                  <option value="reading">Reading &amp; Docs</option>
                </select>
              </div>
              <div>
                <label htmlFor="onb-difficulty" className="pp-label">Preferred Difficulty</label>
                <select
                  id="onb-difficulty"
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value)}
                  className="pp-input"
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>
            </div>
          </section>

          <section className="pp-card p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold">
                  3. Technical Self-Assessment ({skills.length} Skills)
                </h2>
                <p className="text-xs text-ink-muted">
                  Rate your baseline comfort (0–100). Diagnostic quizzes calibrate these objectively.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="h-3.5 w-3.5 text-ink-faint absolute left-3 top-2.5" />
                  <input
                    type="text"
                    aria-label="Filter onboarding skills"
                    value={skillSearch}
                    onChange={(e) => setSkillSearch(e.target.value)}
                    placeholder="Filter skills..."
                    className="pp-input pl-8 py-1.5 text-xs w-40"
                  />
                </div>
                <select
                  aria-label="Filter onboarding skills by category"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="pp-input py-1.5 text-xs w-36"
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-96 overflow-y-auto pr-1">
              {filteredSkills.map((skill) => (
                <div key={skill.id} className="p-3 rounded-lg bg-subtle/60 border border-line">
                  <div className="flex justify-between text-xs font-medium mb-1.5">
                    <span className="text-ink">{skill.name}</span>
                    <span className="font-mono text-accent-text tabular-nums">{ratings[skill.id] ?? 40}%</span>
                  </div>
                  <input
                    type="range"
                    aria-label={`Rate ${skill.name}`}
                    min={0}
                    max={100}
                    step={5}
                    value={ratings[skill.id] ?? 40}
                    onChange={(e) =>
                      setRatings((prev) => ({ ...prev, [skill.id]: Number(e.target.value) }))
                    }
                    className="w-full accent-accent"
                  />
                </div>
              ))}
            </div>
          </section>

          <div className="flex justify-end">
            <button type="submit" disabled={saving} className="pp-btn-primary px-6 py-2.5">
              {saving ? 'Generating Roadmap...' : 'Launch Dashboard & Roadmap'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
