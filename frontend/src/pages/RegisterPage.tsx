import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  Mail,
  Moon,
  Route as RouteIcon,
  Sun,
  User,
} from 'lucide-react';
import { ApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export function RegisterPage() {
  const { register } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [degreeProgram, setDegreeProgram] = useState('B.Tech Computer Science');
  const [semester, setSemester] = useState(5);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const passwordValid = password.length === 0 || password.length >= 8;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await register({
        full_name: fullName,
        email,
        password,
        degree_program: degreeProgram,
        current_semester: semester,
      });
      navigate('/onboarding');
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Registration failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas text-ink grid grid-cols-1 lg:grid-cols-12">
      {/* Left Editorial Context */}
      <div className="hidden lg:flex lg:col-span-5 bg-surface border-r border-line p-10 flex-col justify-between">
        <Link to="/" className="flex items-center gap-2.5 w-fit">
          <div className="h-8 w-8 rounded-lg bg-accent text-accent-ink flex items-center justify-center">
            <RouteIcon className="h-4 w-4" />
          </div>
          <span className="font-semibold text-base tracking-tight">PathPilot AI</span>
        </Link>

        <div className="space-y-5 max-w-sm">
          <p className="pp-eyebrow text-accent-text">Student Onboarding</p>
          <h2 className="text-3xl font-semibold tracking-tight leading-tight">
            Build an evidence-based roadmap for your target engineering role.
          </h2>
          <ul className="space-y-2.5 text-sm text-ink-muted">
            <li>1. Select from 7 software, data, AI/ML, and security tracks.</li>
            <li>2. Index private lecture PDFs for cited academic tutoring.</li>
            <li>3. Measure progress with adaptive quizzes and PDF reports.</li>
          </ul>
        </div>

        <p className="text-xs text-ink-faint">
          Isolated student workspace · Zero shared document leakage
        </p>
      </div>

      {/* Right Form Panel */}
      <div className="lg:col-span-7 flex flex-col justify-between p-6 sm:p-10">
        <div className="flex items-center justify-between">
          <Link to="/" className="lg:hidden flex items-center gap-2">
            <div className="h-7 w-7 rounded-lg bg-accent text-accent-ink flex items-center justify-center">
              <RouteIcon className="h-4 w-4" />
            </div>
            <span className="font-semibold text-sm">PathPilot AI</span>
          </Link>
          <div className="ml-auto">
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
        </div>

        <div className="w-full max-w-md mx-auto my-auto py-8">
          <div className="mb-6">
            <h1 className="text-2xl font-semibold tracking-tight text-ink">Create Student Account</h1>
            <p className="text-sm text-ink-muted mt-1">
              Personalize your AI mentor and career readiness profile.
            </p>
          </div>

          {error && (
            <div role="alert" className="mb-4 pp-alert-error">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="reg-fullname" className="pp-label">Full Name</label>
              <div className="relative">
                <User className="h-4 w-4 text-ink-faint absolute left-3.5 top-2.5" />
                <input
                  id="reg-fullname"
                  type="text"
                  required
                  minLength={2}
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Aarav Patel"
                  className="pp-input pl-10"
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-email" className="pp-label">Academic Email</label>
              <div className="relative">
                <Mail className="h-4 w-4 text-ink-faint absolute left-3.5 top-2.5" />
                <input
                  id="reg-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="aarav@university.edu"
                  className="pp-input pl-10"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label htmlFor="reg-degree" className="pp-label">Degree Program</label>
                <div className="relative">
                  <GraduationCap className="h-4 w-4 text-ink-faint absolute left-3.5 top-2.5" />
                  <input
                    id="reg-degree"
                    type="text"
                    required
                    value={degreeProgram}
                    onChange={(e) => setDegreeProgram(e.target.value)}
                    className="pp-input pl-10"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="reg-semester" className="pp-label">Semester</label>
                <input
                  id="reg-semester"
                  type="number"
                  min={1}
                  max={12}
                  value={semester}
                  onChange={(e) => setSemester(Number(e.target.value))}
                  className="pp-input"
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-password" className="pp-label">
                Password (minimum 8 characters)
              </label>
              <div className="relative">
                <Lock className="h-4 w-4 text-ink-faint absolute left-3.5 top-2.5" />
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a strong password"
                  className={`pp-input pl-10 pr-10 ${!passwordValid ? 'border-status-danger focus:border-status-danger' : ''}`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1.5 p-1 rounded text-ink-faint hover:text-ink"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {!passwordValid && (
                <p className="text-[11px] text-status-danger mt-1">
                  Enter at least 8 characters ({8 - password.length} more needed).
                </p>
              )}
            </div>

            <button type="submit" disabled={submitting} className="pp-btn-primary w-full py-2.5 mt-2">
              {submitting ? 'Creating workspace...' : 'Register & Continue'}
              {!submitting && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-ink-muted">
            Already registered?{' '}
            <Link to="/login" className="text-accent-text font-medium hover:underline">
              Sign in
            </Link>
          </p>
        </div>

        <div className="text-center lg:text-left text-xs text-ink-faint">
          By registering you create a private local/cloud study profile.
        </div>
      </div>
    </div>
  );
}
