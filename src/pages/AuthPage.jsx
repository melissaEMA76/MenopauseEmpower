import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { resetPassword, signIn, signUp } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import { demoMode } from '../lib/supabase.js';
import { config } from '../config.js';
import { DemoBanner } from '../components/Layout.jsx';

export default function AuthPage({ mode }) {
  const isSignup = mode === 'signup';
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  if (user) return <Navigate to={location.state?.from || '/subscribe'} replace />;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setMessage('');
    setBusy(true);
    try {
      if (isSignup) {
        const { needsConfirmation } = await signUp(email, password, name);
        if (needsConfirmation) {
          setMessage('Check your email for a link to confirm your account, then come back to sign in.');
        } else {
          navigate('/subscribe');
        }
      } else {
        await signIn(email, password);
        navigate(location.state?.from || '/app');
      }
    } catch (err) {
      setError(err.message || 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  }

  async function handleReset() {
    setError('');
    if (!email) {
      setError('Enter your email address first.');
      return;
    }
    try {
      await resetPassword(email);
      setMessage('If that email has an account, a reset link is on its way.');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="auth">
      {demoMode && <DemoBanner />}
      <div className="auth-card">
        <Link to="/" className="brand">{config.appName}</Link>
        <h1>{isSignup ? 'Create your account' : 'Welcome back'}</h1>
        <form onSubmit={handleSubmit} className="form">
          {isSignup && (
            <label className="field">
              <span>First name</span>
              <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="given-name" />
            </label>
          )}
          <label className="field">
            <span>Email</span>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          </label>
          <label className="field">
            <span>Password</span>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={isSignup ? 'new-password' : 'current-password'}
            />
            {isSignup && <small>At least 8 characters.</small>}
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          {message && <p className="notice" role="status">{message}</p>}
          <button className="btn btn-primary btn-block" disabled={busy}>
            {busy ? 'Please wait…' : isSignup ? 'Create account' : 'Sign in'}
          </button>
        </form>
        {!isSignup && (
          <button type="button" className="link-button" onClick={handleReset}>
            Forgot your password?
          </button>
        )}
        <p className="switch">
          {isSignup ? 'Already a member? ' : 'New here? '}
          <Link to={isSignup ? '/login' : '/signup'}>{isSignup ? 'Sign in' : 'Create an account'}</Link>
        </p>
      </div>
    </div>
  );
}
