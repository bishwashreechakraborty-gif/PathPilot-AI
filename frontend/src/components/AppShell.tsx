import React, { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bot,
  Compass,
  FileText,
  GraduationCap,
  LayoutDashboard,
  Lightbulb,
  LogOut,
  Map,
  Menu,
  Moon,
  Route as RouteIcon,
  Settings,
  Sun,
  Target,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

import {
  Award,
  Briefcase,
  CalendarDays,
  Cpu,
  FileCheck2,
  FolderGit2,
  MessageSquareCode,
  Network,
  ShieldCheck,
} from 'lucide-react';

const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/readiness', label: 'Readiness Score', icon: ShieldCheck },
      { to: '/achievements', label: 'Achievements', icon: Award },
    ],
  },
  {
    label: 'Study & Practice',
    items: [
      { to: '/assistant', label: 'AI Assistant', icon: Bot },
      { to: '/documents', label: 'Documents', icon: FileText },
      { to: '/quizzes', label: 'Quizzes', icon: GraduationCap },
      { to: '/planner', label: 'Study Planner', icon: CalendarDays },
      { to: '/interviews', label: 'Mock Interviews', icon: MessageSquareCode },
    ],
  },
  {
    label: 'Career & Readiness',
    items: [
      { to: '/skill-gap', label: 'Skill Gap Analysis', icon: Target },
      { to: '/recommendations', label: 'Recommendations', icon: Lightbulb },
      { to: '/roadmap', label: 'Learning Roadmap', icon: Map },
      { to: '/careers', label: 'Career Explorer', icon: Compass },
      { to: '/resume', label: 'Resume Analyzer', icon: FileCheck2 },
      { to: '/github', label: 'GitHub Audit', icon: FolderGit2 },
      { to: '/jobs', label: 'Job Matcher', icon: Briefcase },
      { to: '/knowledge-graph', label: 'Knowledge Graph', icon: Network },
      { to: '/analytics', label: 'Analytics', icon: BarChart3 },
    ],
  },
  {
    label: 'Platform',
    items: [
      { to: '/showcase', label: 'Tech Showcase', icon: Cpu },
      { to: '/settings', label: 'Settings', icon: Settings },
    ],
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const initials =
    user?.full_name
      ?.split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((n) => n[0]?.toUpperCase())
      .join('') || 'PP';

  const sidebarContent = (
    <div className="flex flex-col h-full bg-surface">
      <div className="h-14 px-5 flex items-center justify-between border-b border-line shrink-0">
        <NavLink to="/dashboard" className="flex items-center gap-2.5 group">
          <div className="h-7 w-7 rounded-lg bg-accent text-accent-ink flex items-center justify-center">
            <RouteIcon className="h-4 w-4" />
          </div>
          <span className="font-semibold text-[15px] tracking-tight text-ink">
            PathPilot
          </span>
          <span className="text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-subtle text-ink-muted border border-line">
            AI
          </span>
        </NavLink>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-ink-muted hover:bg-subtle"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Main navigation">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-ink-faint">
              {group.label}
            </p>
            <div className="space-y-0.5">
              {group.items.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 px-3 py-2 min-h-[40px] rounded-lg text-[13px] transition-colors ${
                      isActive
                        ? 'bg-accent-soft text-accent-text font-semibold'
                        : 'text-ink-muted hover:text-ink hover:bg-subtle font-medium'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{label}</span>
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-3 border-t border-line space-y-2.5 shrink-0">
        <div className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg bg-subtle/70 border border-line">
          <div className="h-8 w-8 rounded-full bg-accent text-accent-ink flex items-center justify-center text-xs font-semibold shrink-0">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-ink truncate">
              {user?.full_name || 'Student'}
            </p>
            <p className="text-[11px] text-ink-faint truncate">
              {user?.profile?.target_career_name || 'Career goal unset'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full pp-btn-secondary py-1.5 text-xs text-ink-muted hover:text-status-danger"
          aria-label="Sign out"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-canvas text-ink overflow-x-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 border-r border-line sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex" role="dialog" aria-modal="true" aria-label="Mobile navigation">
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-10 border-r border-line shadow-elevated">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-14 bg-surface/95 backdrop-blur-sm border-b border-line px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-1 rounded-lg border border-line text-ink-muted hover:bg-subtle min-h-[40px] min-w-[40px] flex items-center justify-center"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-medium text-ink truncate">
                {user?.profile?.degree_program || 'Computer Science'}
                <span className="text-ink-faint mx-1.5">·</span>
                <span className="text-ink-muted">Semester {user?.profile?.current_semester || 5}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!user?.profile?.onboarding_completed && (
              <NavLink
                to="/onboarding"
                className="text-xs font-medium px-2.5 py-1.5 rounded-md bg-status-warning-bg text-status-warning border border-status-warning-border hover:opacity-90 transition"
              >
                Finish Setup
              </NavLink>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              className="pp-btn-secondary py-1.5 px-3 text-xs min-h-[36px]"
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="h-3.5 w-3.5 text-botanical-gold" />
                  <span className="hidden sm:inline">Light</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5 text-ink-muted" />
                  <span className="hidden sm:inline">Dark</span>
                </>
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto pp-fade-in">
          {children}
        </main>
      </div>
    </div>
  );
}
