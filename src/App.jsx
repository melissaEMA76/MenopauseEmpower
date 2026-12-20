import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './lib/auth.jsx';
import { hasAccess } from './lib/api.js';
import Layout from './components/Layout.jsx';
import Landing from './pages/Landing.jsx';
import AuthPage from './pages/AuthPage.jsx';
import Subscribe from './pages/Subscribe.jsx';
import Today from './pages/Today.jsx';
import Trends from './pages/Trends.jsx';
import Learn from './pages/Learn.jsx';
import Article from './pages/Article.jsx';
import Clinic from './pages/Clinic.jsx';
import Account from './pages/Account.jsx';

function Loading() {
  return <div className="page-loading" aria-live="polite">Loading…</div>;
}

// Signed-in users only.
function RequireUser({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Loading />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return children;
}

// Signed-in users with an active or trialing subscription only.
function RequireMember({ children }) {
  const { user, profile, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Loading />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  // Coming back from Stripe: let Today wait for the payment to be confirmed.
  const fromCheckout = new URLSearchParams(location.search).get('checkout') === 'success';
  if (!hasAccess(profile) && !fromCheckout) return <Navigate to="/subscribe" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/signup" element={<AuthPage mode="signup" />} />
      <Route element={<Layout />}>
        <Route path="/subscribe" element={<RequireUser><Subscribe /></RequireUser>} />
        <Route path="/account" element={<RequireUser><Account /></RequireUser>} />
        <Route path="/app" element={<RequireMember><Today /></RequireMember>} />
        <Route path="/trends" element={<RequireMember><Trends /></RequireMember>} />
        <Route path="/learn" element={<RequireMember><Learn /></RequireMember>} />
        <Route path="/learn/:slug" element={<RequireMember><Article /></RequireMember>} />
        <Route path="/clinic" element={<RequireMember><Clinic /></RequireMember>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
