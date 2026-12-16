import React, { useEffect, useState } from 'react';
import { Moon, Save, Search, Sun } from 'lucide-react';
import { api, ApiError } from '../api/client';
import { PageHeader } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import type { CareerProfile, SkillItem } from '../types';

export function SettingsPage() {
  const { user, refreshUser } = useAuth();
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();

  const [careers, setCareers] = useState<CareerProfile[]>([]);
  const [skills, setSkills] = useState<SkillItem[]>([]);

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [degreeProgram, setDegreeProgram] = useState(user?.profile?.degree_program || 'B.Tech CSE');
  const [semester, setSemester] = useState(user?.profile?.current_semester || 5);
  const [careerId, setCareerId] = useState(user?.profile?.target_career_id || '');
  const [weeklyHours, setWeeklyHours] = useState(user?.profile?.weekly_study_hours || 10);
  const [learningStyle, setLearningStyle] = useState(user?.profile?.learning_style || 'balanced');
  const [difficulty, setDifficulty] = useState(user?.profile?.preferred_difficulty || 'intermediate');
  const [bio, setBio] = useState(user?.profile?.bio || '');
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
        const map: Record<string, number> = {};
        sData.forEach((s) => {
          map[s.id] = s.self_rating;
        });
        setRatings(map);
      })
      .catch((err) => setError(err instanceof ApiError ? err.detail : 'Failed to load profile data'));
  }, []);

  const categories = ['All', ...Array.from(new Set(skills.map((s) => s.category)))];
  const filteredSkills = skills.filter((s) => {
    const matchesCat = categoryFilter === 'All' || s.category === categoryFilter;
    const matchesSearch =
      !skillSearch.trim() ||
      s.name.toLowerCase().includes(skillSearch.toLowerCase()) ||
      s.category.toLowerCase().includes(skillSearch.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await api.put('/profile', {
        full_name: fullName,
        degree_program: degreeProgram,
        current_semester: semester,
        target_career_id: careerId || null,
        weekly_study_hours: weeklyHours,
        learning_style: learningStyle,
        preferred_difficulty: difficulty,
        bio,
        skill_ratings: Object.entries(ratings).map(([skill_id, self_rating]) => ({
          skill_id,
          self_rating,
        })),
      });
      await refreshUser();
      showToast('Profile, preferences, and skill ratings saved.', 'success');
    } catch (err) {
      const msg = err instanceof ApiError ? err.detail : 'Failed to save settings';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader
        eyebrow="Account"
        title="Profile & Settings"
        description={`Manage your theme appearance, academic profile, career goal, and all ${skills.length} skill self-ratings.`}
      />

      {error && (
        <div role="alert" className="pp-alert-error">
          {error}
        </div>
      )}

      {/* Theme Appearance Selector */}
      <section className="pp-card p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-ink">Appearance &amp; Theme</h2>
          <p className="text-xs text-ink-muted">
            Select Light (default) or Dark mode. Your preference is saved locally across sessions.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Theme selection">
          <button
            type="button"
            role="radio"
            aria-checked={theme === 'light'}
            onClick={() => setTheme('light')}
            className={`p-4 rounded-lg border text-left flex items-center gap-3 transition-colors ${
              theme === 'light'
                ? 'border-accent bg-accent-soft'
                : 'border-line bg-surface hover:bg-subtle/50'
            }`}
          >
            <div className="h-9 w-9 rounded-lg bg-surface border border-line flex items-center justify-center text-botanical-gold">
              <Sun className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-ink">Light Mode</p>
              <p className="text-xs text-ink-muted">Warm off-white editorial workspace</p>
            </div>
          </button>

          <button
            type="button"
            role="radio"
            aria-checked={theme === 'dark'}
            onClick={() => setTheme('dark')}
            className={`p-4 rounded-lg border text-left flex items-center gap-3 transition-colors ${
              theme === 'dark'
                ? 'border-accent bg-accent-soft'
                : 'border-line bg-surface hover:bg-subtle/50'
            }`}
          >
            <div className="h-9 w-9 rounded-lg bg-surface border border-line flex items-center justify-center text-accent-text">
              <Moon className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-ink">Dark Mode</p>
              <p className="text-xs text-ink-muted">Refined charcoal &amp; slate surfaces</p>
            </div>
          </button>
        </div>
      </section>

      <form onSubmit={handleSave} className="space-y-6">
        <section className="pp-card p-6 space-y-4">
          <h2 className="text-base font-semibold text-ink">Academic &amp; Career Preferences</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="settings-fullname" className="pp-label">Full Name</label>
              <input id="settings-fullname" type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} className="pp-input" />
            </div>
            <div>
              <label htmlFor="settings-degree" className="pp-label">Degree Program</label>
              <input id="settings-degree" type="text" value={degreeProgram} onChange={(e) => setDegreeProgram(e.target.value)} className="pp-input" />
            </div>
            <div>
              <label htmlFor="settings-semester" className="pp-label">Semester</label>
              <input id="settings-semester" type="number" min={1} max={12} value={semester} onChange={(e) => setSemester(Number(e.target.value))} className="pp-input" />
            </div>
            <div>
              <label htmlFor="settings-career" className="pp-label">Target Career</label>
              <select id="settings-career" value={careerId} onChange={(e) => setCareerId(e.target.value)} className="pp-input">
                <option value="">Select career...</option>
                {careers.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="settings-hours" className="pp-label">Weekly Study Hours</label>
              <input id="settings-hours" type="number" min={1} max={80} value={weeklyHours} onChange={(e) => setWeeklyHours(Number(e.target.value))} className="pp-input" />
            </div>
            <div>
              <label htmlFor="settings-style" className="pp-label">Learning Style</label>
              <select id="settings-style" value={learningStyle} onChange={(e) => setLearningStyle(e.target.value as typeof learningStyle)} className="pp-input">
                <option value="balanced">Balanced</option>
                <option value="hands_on">Hands-On Projects</option>
                <option value="visual">Visual &amp; Diagrams</option>
                <option value="reading">Reading &amp; Docs</option>
              </select>
            </div>
            <div>
              <label htmlFor="settings-difficulty" className="pp-label">Preferred Quiz Difficulty</label>
              <select id="settings-difficulty" value={difficulty} onChange={(e) => setDifficulty(e.target.value as typeof difficulty)} className="pp-input">
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label htmlFor="settings-bio" className="pp-label">Bio / Placement Goals</label>
              <textarea id="settings-bio" rows={3} value={bio} onChange={(e) => setBio(e.target.value)} className="pp-input" />
            </div>
          </div>
        </section>

        <section className="pp-card p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-ink">
                Technical Skill Self-Ratings ({skills.length} Skills)
              </h2>
              <p className="text-xs text-ink-muted">
                Search or filter across the full CSE skill taxonomy.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="h-3.5 w-3.5 text-ink-faint absolute left-3 top-2.5" />
                <input
                  type="text"
                  aria-label="Search skills"
                  value={skillSearch}
                  onChange={(e) => setSkillSearch(e.target.value)}
                  placeholder="Search skills..."
                  className="pp-input pl-8 py-1.5 text-xs w-44"
                />
              </div>
              <select
                aria-label="Filter skills by category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="pp-input py-1.5 text-xs w-40"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
          </div>

          {filteredSkills.length === 0 ? (
            <p className="text-xs text-ink-muted py-4 text-center">No skills match your search filter.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredSkills.map((s) => (
                <div key={s.id} className="p-3 rounded-lg bg-subtle/60 border border-line">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-medium text-ink">{s.name}</span>
                    <span className="font-mono text-accent-text font-semibold tabular-nums">
                      {ratings[s.id] ?? 0}%
                    </span>
                  </div>
                  <p className="text-[11px] text-ink-faint mb-1.5">
                    {s.category} · Empirical Assessment: {s.assessment_score.toFixed(0)}% ({s.assessments_count} quizzes)
                  </p>
                  <input
                    type="range"
                    aria-label={`Self rating for ${s.name}`}
                    min={0}
                    max={100}
                    step={5}
                    value={ratings[s.id] ?? 0}
                    onChange={(e) => setRatings((p) => ({ ...p, [s.id]: Number(e.target.value) }))}
                    className="w-full accent-accent"
                  />
                </div>
              ))}
            </div>
          )}
        </section>

        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="pp-btn-primary">
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
