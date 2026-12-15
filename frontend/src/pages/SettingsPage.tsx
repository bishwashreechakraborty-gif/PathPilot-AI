import React, { useEffect, useState } from 'react';
import { Save, Search, Settings } from 'lucide-react';
import { api, ApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { CareerProfile, SkillItem } from '../types';

export function SettingsPage() {
  const { user, refreshUser } = useAuth();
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
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Settings className="h-6 w-6 text-brand-purple" />
          Profile &amp; Learning Preferences
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Manage your academic details, target career track, study schedule, and all {skills.length} skill self-ratings.
        </p>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-500">
          {error}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        <div className="glass-card p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="settings-fullname" className="block text-xs font-medium text-slate-500 mb-1">Full Name</label>
            <input id="settings-fullname" type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} className="input-field" />
          </div>
          <div>
            <label htmlFor="settings-degree" className="block text-xs font-medium text-slate-500 mb-1">Degree Program</label>
            <input id="settings-degree" type="text" value={degreeProgram} onChange={(e) => setDegreeProgram(e.target.value)} className="input-field" />
          </div>
          <div>
            <label htmlFor="settings-semester" className="block text-xs font-medium text-slate-500 mb-1">Semester</label>
            <input id="settings-semester" type="number" min={1} max={12} value={semester} onChange={(e) => setSemester(Number(e.target.value))} className="input-field" />
          </div>
          <div>
            <label htmlFor="settings-career" className="block text-xs font-medium text-slate-500 mb-1">Target Career</label>
            <select id="settings-career" value={careerId} onChange={(e) => setCareerId(e.target.value)} className="input-field">
              <option value="">Select career...</option>
              {careers.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="settings-hours" className="block text-xs font-medium text-slate-500 mb-1">Weekly Study Hours</label>
            <input id="settings-hours" type="number" min={1} max={80} value={weeklyHours} onChange={(e) => setWeeklyHours(Number(e.target.value))} className="input-field" />
          </div>
          <div>
            <label htmlFor="settings-style" className="block text-xs font-medium text-slate-500 mb-1">Learning Style</label>
            <select id="settings-style" value={learningStyle} onChange={(e) => setLearningStyle(e.target.value as typeof learningStyle)} className="input-field">
              <option value="balanced">Balanced</option>
              <option value="hands_on">Hands-On Projects</option>
              <option value="visual">Visual &amp; Diagrams</option>
              <option value="reading">Reading &amp; Docs</option>
            </select>
          </div>
          <div>
            <label htmlFor="settings-difficulty" className="block text-xs font-medium text-slate-500 mb-1">Preferred Quiz Difficulty</label>
            <select id="settings-difficulty" value={difficulty} onChange={(e) => setDifficulty(e.target.value as typeof difficulty)} className="input-field">
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <label htmlFor="settings-bio" className="block text-xs font-medium text-slate-500 mb-1">Bio / Placement Goals</label>
            <textarea id="settings-bio" rows={3} value={bio} onChange={(e) => setBio(e.target.value)} className="input-field" />
          </div>
        </div>

        <div className="glass-card p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold">Technical Skill Self-Ratings ({skills.length} Skills)</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Search or filter across the full CSE skill taxonomy.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  aria-label="Search skills"
                  value={skillSearch}
                  onChange={(e) => setSkillSearch(e.target.value)}
                  placeholder="Search skills..."
                  className="input-field pl-8 py-1.5 text-xs w-44"
                />
              </div>
              <select
                aria-label="Filter skills by category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="input-field py-1.5 text-xs w-40"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
          </div>

          {filteredSkills.length === 0 ? (
            <p className="text-xs text-slate-500 py-4 text-center">No skills match your search filter.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredSkills.map((s) => (
                <div key={s.id} className="p-3 rounded-xl bg-slate-100/70 dark:bg-navy-800/60">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-medium">{s.name}</span>
                    <span className="text-brand-purple dark:text-blue-400 font-semibold">
                      {ratings[s.id] ?? 0}%
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mb-1.5">
                    {s.category} • Empirical Assessment: {s.assessment_score.toFixed(0)}% ({s.assessments_count} quizzes)
                  </p>
                  <input
                    type="range"
                    aria-label={`Self rating for ${s.name}`}
                    min={0}
                    max={100}
                    step={5}
                    value={ratings[s.id] ?? 0}
                    onChange={(e) => setRatings((p) => ({ ...p, [s.id]: Number(e.target.value) }))}
                    className="w-full accent-brand-purple"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="btn-primary">
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
