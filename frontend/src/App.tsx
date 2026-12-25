import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import CompleteProfilePage from './pages/CompleteProfilePage';
import DashboardPage from './pages/DashboardPage';
import TransactionsPage from './pages/TransactionsPage';
import IncomePage from './pages/IncomePage';
import ExpensePage from './pages/ExpensePage';
import SettingsPage from './pages/SettingsPage';
import { PageSkeleton } from './components/LoadingStates';

const NotificationsPage = lazy(() => import('./pages/NotificationsPage'));
const MarketPage = lazy(() => import('./pages/MarketPage'));

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LoginPage />} />
        <Route path="/complete-profile" element={<CompleteProfilePage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/transactions" element={<TransactionsPage />} />
        <Route path="/income" element={<IncomePage />} />
        <Route path="/expenses" element={<ExpensePage />} />
        <Route
          path="/notifications"
          element={
            <Suspense fallback={<PageSkeleton label="notifikasi" />}>
              <NotificationsPage />
            </Suspense>
          }
        />
        <Route path="/market" element={
          <Suspense fallback={<PageSkeleton label="ikhtisar pasar" />}>
            <MarketPage />
          </Suspense>
        } />
        <Route path="/settings" element={<SettingsPage />} />
      </Routes>
    </BrowserRouter>
  );
}
