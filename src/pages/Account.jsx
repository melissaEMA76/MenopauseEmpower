import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import { hasAccess, openBillingPortal, signOut } from '../lib/api.js';
import { demoMode } from '../lib/supabase.js';

const STATUS_TEXT = {
  trialing: 'Free trial',
  active: 'Active',
  past_due: 'Payment overdue: please update your card',
  unpaid: 'Unpaid',
  canceled: 'Cancelled',
  incomplete: 'Payment not completed',
  incomplete_expired: 'Payment not completed',
  paused: 'Paused',
};

export default function Account() {
  const { user, profile, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const status = profile?.subscription_status;
  const member = hasAccess(profile);

  async function handleBilling() {
    setBusy(true);
    setError('');
    try {
      const url = await openBillingPortal();
      if (url.startsWith('http')) window.location.href = url;
      else {
        await refreshProfile();
        navigate(url);
      }
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  async function handleSignOut() {
    await signOut();
    navigate('/');
  }

  const renews = profile?.current_period_end
    ? new Date(profile.current_period_end).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })
    : null;

  return (
    <section className="narrow">
      <h1>Account</h1>
      <div className="card">
        <dl className="details">
          <dt>Email</dt>
          <dd>{user?.email}</dd>
          <dt>Membership</dt>
          <dd>{STATUS_TEXT[status] || 'Not started'}</dd>
          {renews && member && (
            <>
              <dt>{profile.cancel_at_period_end ? 'Ends on' : status === 'trialing' ? 'Trial ends' : 'Renews'}</dt>
              <dd>{renews}</dd>
            </>
          )}
        </dl>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="button-row">
          {profile?.stripe_customer_id || (demoMode && member) ? (
            <button className="btn btn-secondary" onClick={handleBilling} disabled={busy}>
              {busy ? 'Opening…' : 'Manage billing or cancel'}
            </button>
          ) : null}
          {!member && <Link to="/subscribe" className="btn btn-primary">Start membership</Link>}
        </div>
      </div>
      <button className="btn btn-quiet" onClick={handleSignOut}>Sign out</button>
    </section>
  );
}
