import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import { hasAccess } from '../lib/api.js';
import { demoMode } from '../lib/supabase.js';
import { config } from '../config.js';
import { DemoBanner } from '../components/Layout.jsx';

const features = [
  {
    title: 'Track how you really feel',
    text: 'Log hot flushes, sleep, mood, energy and more in under a minute a day.',
  },
  {
    title: 'See your patterns',
    text: 'Clear charts show what is improving and what needs attention, ready to share at your appointment.',
  },
  {
    title: 'Learn from clinicians',
    text: 'Plain-language guides on perimenopause, symptoms, treatment options and long-term health.',
  },
  {
    title: 'Care when you need it',
    text: 'Book a consultation with our clinic straight from the app.',
  },
];

export default function Landing() {
  const { user, profile, loading } = useAuth();
  if (!loading && user && hasAccess(profile)) return <Navigate to="/app" replace />;

  return (
    <div className="landing">
      {demoMode && <DemoBanner />}
      <header className="landing-top">
        <span className="brand">{config.appName}</span>
        <Link to={user ? '/subscribe' : '/login'} className="link-quiet">
          {user ? 'Continue' : 'Sign in'}
        </Link>
      </header>

      <section className="hero">
        <p className="eyebrow">Empower Menopause</p>
        <h1>{config.tagline}</h1>
        <p className="lede">
          A private space to track your symptoms, understand your body and get expert support
          through perimenopause and menopause.
        </p>
        <div className="hero-actions">
          <Link to="/signup" className="btn btn-primary">
            {config.trialDays > 0 ? `Start your ${config.trialDays}-day free trial` : 'Join now'}
          </Link>
          <span className="hero-note">Cancel any time.</span>
        </div>
      </section>

      <section className="features" aria-label="What you get">
        {features.map((f) => (
          <div key={f.title} className="feature">
            <h2>{f.title}</h2>
            <p>{f.text}</p>
          </div>
        ))}
      </section>

      <section className="pricing" aria-labelledby="pricing-title">
        <div className="price-card">
          <h2 id="pricing-title">Membership</h2>
          <p className="price">{config.priceLabel}</p>
          <ul className="ticks">
            <li>Daily symptom tracker</li>
            <li>Trend charts you can show your clinician</li>
            <li>Full education library</li>
            <li>Clinic booking</li>
          </ul>
          <Link to="/signup" className="btn btn-primary btn-block">
            {config.trialDays > 0 ? 'Start free trial' : 'Join now'}
          </Link>
          {config.trialDays > 0 && (
            <p className="fine">
              Free for {config.trialDays} days, then {config.priceShort} a month. We take your card
              details when you sign up, but you won't be charged if you cancel before the trial ends.
            </p>
          )}
        </div>
      </section>

      <footer className="landing-foot">
        <p>
          Information in this app is general and is not a substitute for advice from your own
          doctor or nurse. In an emergency call your local emergency number.
        </p>
      </footer>
    </div>
  );
}
