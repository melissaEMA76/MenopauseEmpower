import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { hasAccess, startCheckout } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import { config } from '../config.js';

export default function Subscribe() {
  const { profile, refreshProfile } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const cancelled = new URLSearchParams(location.search).get('checkout') === 'cancelled';
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (hasAccess(profile)) return <Navigate to="/app" replace />;

  async function handleStart() {
    setBusy(true);
    setError('');
    try {
      const url = await startCheckout();
      if (url.startsWith('http')) {
        window.location.href = url;
      } else {
        await refreshProfile();
        navigate(url);
      }
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  const lapsed = ['canceled', 'past_due', 'unpaid', 'incomplete_expired'].includes(profile?.subscription_status);

  return (
    <section className="narrow">
      <h1>{lapsed ? 'Welcome back' : 'One last step'}</h1>
      <p className="lede">
        {lapsed
          ? 'Your membership has ended. Restart it to pick up where you left off: your history is still here.'
          : 'Start your membership to unlock the tracker, your trend charts, the education library and clinic booking.'}
      </p>
      {cancelled && <p className="notice">No problem, you haven't been charged. You can start whenever you're ready.</p>}
      <div className="price-card">
        <h2>Membership</h2>
        <p className="price">{config.priceLabel}</p>
        {config.trialDays > 0 && !lapsed && (
          <p className="fine">
            Your first {config.trialDays} days are free. Add your card now and you'll be charged{' '}
            {config.priceShort} a month after the trial, unless you cancel before it ends from your
            Account page.
          </p>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn btn-primary btn-block" onClick={handleStart} disabled={busy}>
          {busy ? 'Opening secure checkout…' : config.trialDays > 0 && !lapsed ? 'Start free trial' : 'Continue to payment'}
        </button>
        <p className="fine">Payments are handled securely by Stripe. We never see your card details.</p>
      </div>
    </section>
  );
}
