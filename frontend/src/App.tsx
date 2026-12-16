import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AppShell } from './components/AppShell';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { ReadinessPage } from './pages/ReadinessPage';
import { ResumeAnalyzerPage } from './pages/ResumeAnalyzerPage';
import { MockInterviewPage } from './pages/MockInterviewPage';
import { GitHubEvaluatorPage } from './pages/GitHubEvaluatorPage';
import { PlannerPage } from './pages/PlannerPage';
import { JobMatcherPage } from './pages/JobMatcherPage';
import { KnowledgeGraphPage } from './pages/KnowledgeGraphPage';
import { AchievementsPage } from './pages/AchievementsPage';
import { ShowcasePage } from './pages/ShowcasePage';
import { AssistantPage } from './pages/AssistantPage';
import { CareersPage } from './pages/CareersPage';
import { DashboardPage } from './pages/DashboardPage';
import { DocumentsPage } from './pages/DocumentsPage';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { QuizzesPage } from './pages/QuizzesPage';
import { RecommendationsPage } from './pages/RecommendationsPage';
import { RegisterPage } from './pages/RegisterPage';
import { RoadmapPage } from './pages/RoadmapPage';
import { SettingsPage } from './pages/SettingsPage';
import { SkillGapPage } from './pages/SkillGapPage';

export function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route
              path="/onboarding"
              element={
                <ProtectedRoute>
                  <OnboardingPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <AppShell>
                    <DashboardPage />
                  </AppShell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/assistant"
              element={
                <ProtectedRoute>
                  <AppShell>
                    <AssistantPage />
                  </AppShell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/documents"
              element={
                <ProtectedRoute>
                  <AppShell>
                    <DocumentsPage />
                  </AppShell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/quizzes"
              element={
                <ProtectedRoute>
                  <AppShell>
                    <QuizzesPage />
                  </AppShell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/skill-gap"
              element={
                <ProtectedRoute>
                  <AppShell>
                    <SkillGapPage />
                  </AppShell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/recommendations"
              element={
                <ProtectedRoute>
                  <AppShell>
                    <RecommendationsPage />
                  </AppShell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/careers"
              element={
                <ProtectedRoute>
                  <AppShell>
                    <CareersPage />
                  </AppShell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/roadmap"
              element={
                <ProtectedRoute>
                  <AppShell>
                    <RoadmapPage />
                  </AppShell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/analytics"
              element={
                <ProtectedRoute>
                  <AppShell>
                    <AnalyticsPage />
                  </AppShell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/readiness"
              element={
                <ProtectedRoute>
                  <AppShell>
                    <ReadinessPage />
                  </AppShell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/resume"
              element={
                <ProtectedRoute>
                  <AppShell>
                    <ResumeAnalyzerPage />
                  </AppShell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/interviews"
              element={
                <ProtectedRoute>
                  <AppShell>
                    <MockInterviewPage />
                  </AppShell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/github"
              element={
                <ProtectedRoute>
                  <AppShell>
                    <GitHubEvaluatorPage />
                  </AppShell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/planner"
              element={
                <ProtectedRoute>
                  <AppShell>
                    <PlannerPage />
                  </AppShell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/jobs"
              element={
                <ProtectedRoute>
                  <AppShell>
                    <JobMatcherPage />
                  </AppShell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/knowledge-graph"
              element={
                <ProtectedRoute>
                  <AppShell>
                    <KnowledgeGraphPage />
                  </AppShell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/achievements"
              element={
                <ProtectedRoute>
                  <AppShell>
                    <AchievementsPage />
                  </AppShell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/showcase"
              element={
                <ProtectedRoute>
                  <AppShell>
                    <ShowcasePage />
                  </AppShell>
                </ProtectedRoute>
              }
            />
            <Route
              path="/settings"
              element={
                <ProtectedRoute>
                  <AppShell>
                    <SettingsPage />
                  </AppShell>
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
        </ToastProvider>
    </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
