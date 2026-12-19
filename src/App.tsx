import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { Skeleton } from './components/ui/Primitives';
import { ToastProvider } from './components/ui/ToastProvider';
import { AdminPage } from './pages/AdminPage';
import { AlumniMatchPage } from './pages/AlumniMatchPage';
import { AskSanadPage } from './pages/AskSanadPage';
import { CheckClaimPage } from './pages/CheckClaimPage';
import { CommunityPage } from './pages/CommunityPage';
import { ContributePage } from './pages/ContributePage';
import { ExplorePage } from './pages/ExplorePage';
import { First90DaysPage } from './pages/First90DaysPage';
import { HomePage } from './pages/HomePage';
import { HowItWorksPage } from './pages/HowItWorksPage';
import { MySpacePage } from './pages/MySpacePage';
import { SafetyCenterPage } from './pages/SafetyCenterPage';
import { SettingsPage } from './pages/SettingsPage';

const GraphExplorerPage = lazy(() => import('./pages/GraphExplorerPage'));
const InsightsPage = lazy(() => import('./pages/InsightsPage'));

function RouteSkeleton() {
  return (
    <div className="space-y-4 py-4">
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-4 w-96 max-w-full" />
      <Skeleton className="h-96 w-full" />
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <BrowserRouter>
        <AppShell>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/ask" element={<AskSanadPage />} />
            <Route path="/check-claim" element={<CheckClaimPage />} />
            <Route path="/alumni" element={<AlumniMatchPage />} />
            <Route path="/plan" element={<First90DaysPage />} />

            <Route path="/explore" element={<Navigate to="/explore/universities" replace />} />
            <Route path="/explore/universities" element={<ExplorePage section="universities" />} />
            <Route path="/explore/universities/:id" element={<ExplorePage section="universities" />} />
            <Route path="/explore/scholarships" element={<ExplorePage section="scholarships" />} />
            <Route path="/explore/cities" element={<ExplorePage section="cities" />} />
            <Route path="/explore/costs" element={<ExplorePage section="costs" />} />
            <Route path="/explore/glossary" element={<ExplorePage section="glossary" />} />
            <Route path="/explore/compare" element={<ExplorePage section="compare" />} />

            <Route path="/community" element={<CommunityPage />} />
            <Route path="/contribute" element={<ContributePage />} />
            <Route
              path="/graph"
              element={
                <Suspense fallback={<RouteSkeleton />}>
                  <GraphExplorerPage />
                </Suspense>
              }
            />

            <Route path="/safety" element={<SafetyCenterPage />} />
            <Route path="/my-space" element={<MySpacePage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route
              path="/insights"
              element={
                <Suspense fallback={<RouteSkeleton />}>
                  <InsightsPage />
                </Suspense>
              }
            />
            <Route path="/how-it-works" element={<HowItWorksPage />} />
            <Route path="/settings" element={<SettingsPage />} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AppShell>
      </BrowserRouter>
    </ToastProvider>
  );
}
