import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Lock, Mail, Moon, Route as RouteIcon, Sun } from 'lucide-react';
import { ApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export function LoginPage() {
  const { login } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const user = await login(email, password);
      navigate(user.profile?.onboarding_completed ? '/dashboard' : '/onboarding');
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Unable to sign in. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas text-ink grid grid-cols-1 lg:grid-cols-12">
      {/* Left Editorial Context Column */}
      <div className="hidden lg:flex lg:col-span-5 bg-surface border-r border-line p-10 flex-col justify-between">
        <Link to="/" className="flex items-center gap-2.5 w-fit">
          <div className="h-8 w-8 rounded-lg bg-accent text-accent-ink flex items-center justify-center">
            <RouteIcon className="h-4 w-4" />
          </div>
          <span className="font-semibold text-base tracking-tight">PathPilot AI</span>
        </Link>

        <div className="space-y-5 max-w-sm">
          <p className="pp-eyebrow text-accent-text">Academic &amp; Career Workspace</p>
          <h2 className="text-3xl font-semibold tracking-tight leading-tight">
            Resume your study roadmap and skill diagnostics.
          </h2>
          <p className="text-sm text-ink-muted leading-relaxed">
            Access your private PDF knowledge base, cited RAG tutor conversations, adaptive quizzes,
            and personalized weekly milestones.
          </p>
        </div>

        <p className="text-xs text-ink-faint">
          Student-isolated storage · JWT authentication · Deterministic ML analytics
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
          <div className="mb-7">
            <h1 className="text-2xl font-semibold tracking-tight text-ink">Welcome back</h1>
            <p className="text-sm text-ink-muted mt-1">
              Sign in to continue your PathPilot AI learning journey.
            </p>
          </div>

          {error && (
            <div role="alert" className="mb-5 pp-alert-error">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="pp-label">
                Academic Email
              </label>
              <div className="relative">
                <Mail className="h-4 w-4 text-ink-faint absolute left-3.5 top-2.5" />
                <input
                  id="login-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@university.edu"
                  className="pp-input pl-10"
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-password" className="pp-label">
                Password
              </label>
              <div className="relative">
                <Lock className="h-4 w-4 text-ink-faint absolute left-3.5 top-2.5" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="pp-input pl-10 pr-10"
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
            </div>

            <button type="submit" disabled={submitting} className="pp-btn-primary w-full py-2.5 mt-2">
              {submitting ? 'Signing in...' : 'Sign In'}
              {!submitting && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-ink-muted">
            New to PathPilot AI?{' '}
            <Link to="/register" className="text-accent-text font-medium hover:underline">
              Create an account
            </Link>
          </p>
        </div>

        <div className="text-center lg:text-left text-xs text-ink-faint">
          Need an account? Registration takes under a minute.
        </div>
      </div>
    </div>
  );
}
