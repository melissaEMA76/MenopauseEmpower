import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import { addSampleData, hasAccess, listLogs, saveLog, toDateStr } from '../lib/api.js';
import { demoMode } from '../lib/supabase.js';
import { COUNT_FIELDS, SCALE_FIELDS, emptyLog } from '../lib/symptoms.js';

export default function Today() {
  const { user, profile, refreshProfile } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const fromCheckout = new URLSearchParams(location.search).get('checkout') === 'success';

  // After Stripe, the payment confirmation can take a few seconds to arrive.
  const [waiting, setWaiting] = useState(fromCheckout && !hasAccess(profile));
  useEffect(() => {
    if (!waiting) return;
    let tries = 0;
    const timer = setInterval(async () => {
      tries += 1;
      const p = await refreshProfile();
      if (hasAccess(p)) {
        setWaiting(false);
        clearInterval(timer);
      } else if (tries > 15) {
        clearInterval(timer);
        navigate('/subscribe', { replace: true });
      }
    }, 2000);
    return () => clearInterval(timer);
  }, [waiting, refreshProfile, navigate]);

  const todayStr = toDateStr(new Date());
  const [date, setDate] = useState(todayStr);
  const [logs, setLogs] = useState([]);
  const [form, setForm] = useState(emptyLog(todayStr));
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  async function load() {
    try {
      setLogs(await listLogs(365));
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    if (!waiting) load();
  }, [waiting]);

  useEffect(() => {
    const existing = logs.find((l) => l.log_date === date);
    setForm(existing ? { ...emptyLog(date), ...existing } : emptyLog(date));
    setStatus('');
  }, [date, logs]);

  if (waiting) {
    return (
      <section className="narrow center">
        <h1>Setting up your membership…</h1>
        <p className="lede">This only takes a moment.</p>
      </section>
    );
  }

  const name = user?.user_metadata?.name;
  const alreadyLogged = logs.some((l) => l.log_date === date);
  const streak = countStreak(logs, todayStr);

  function update(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
    setStatus('');
  }

  async function handleSave(e) {
    e.preventDefault();
    setError('');
    setStatus('Saving…');
    try {
      const { sample, id, user_id, created_at, ...clean } = form;
      await saveLog(clean);
      await load();
      setStatus('Saved');
    } catch (err) {
      setStatus('');
      setError(err.message);
    }
  }

  return (
    <section>
      {fromCheckout && (
        <p className="notice">Welcome{name ? `, ${name}` : ''}! Your membership is active.</p>
      )}
      <div className="page-head">
        <div>
          <h1>{date === todayStr ? 'How are you today?' : `Entry for ${formatDate(date)}`}</h1>
          <p className="muted">
            {streak > 1 ? `${streak} days logged in a row. ` : ''}
            Takes less than a minute.
          </p>
        </div>
        <label className="date-pick">
          <span>Date</span>
          <input type="date" value={date} max={todayStr} onChange={(e) => e.target.value && setDate(e.target.value)} />
        </label>
      </div>

      <form className="log-form" onSubmit={handleSave}>
        <div className="log-col">
        <div className="card">
          <h2 className="card-title">Counts</h2>
          {COUNT_FIELDS.map((f) => (
            <div key={f.key} className="counter">
              <div>
                <div className="counter-label">{f.label}</div>
                <div className="muted small">{f.help}</div>
              </div>
              <div className="stepper">
                <button type="button" aria-label={`Fewer ${f.label}`} onClick={() => update(f.key, Math.max(0, form[f.key] - 1))}>−</button>
                <output aria-live="polite">{form[f.key]}</output>
                <button type="button" aria-label={`More ${f.label}`} onClick={() => update(f.key, Math.min(f.max, form[f.key] + 1))}>+</button>
              </div>
            </div>
          ))}
        </div>

        <div className="card notes-card">
          <label className="check">
            <input type="checkbox" checked={!!form.bleeding} onChange={(e) => update('bleeding', e.target.checked)} />
            <span>Period or bleeding today</span>
          </label>
          <label className="field">
            <span>Notes</span>
            <textarea
              rows="3"
              value={form.notes || ''}
              onChange={(e) => update('notes', e.target.value)}
              placeholder="Anything else: triggers, medication changes, how your day went…"
            />
          </label>
        </div>

        </div>

        <div className="card">
          <h2 className="card-title">How you feel (0 to 10)</h2>
          {SCALE_FIELDS.map((f) => (
            <div key={f.key} className="scale">
              <div className="scale-head">
                <label htmlFor={f.key}>{f.label}</label>
                <span className="scale-value">{form[f.key]}</span>
              </div>
              <input
                id={f.key}
                type="range"
                min="0"
                max="10"
                step="1"
                value={form[f.key]}
                onChange={(e) => update(f.key, Number(e.target.value))}
              />
              <div className="scale-ends"><span>{f.low}</span><span>{f.high}</span></div>
            </div>
          ))}
        </div>

        {error && <p className="error" role="alert">{error}</p>}
        <div className="save-row">
          <button className="btn btn-primary">{alreadyLogged ? 'Update entry' : 'Save entry'}</button>
          {status && <span className="muted" role="status">{status}</span>}
          {status === 'Saved' && <Link to="/trends" className="link-quiet">See your trends →</Link>}
        </div>
      </form>

      {demoMode && logs.length < 5 && (
        <div className="card demo-tools">
          <p className="muted small">Preview only: fill the last four weeks with example entries to see the trend charts.</p>
          <button type="button" className="btn btn-secondary" onClick={() => { addSampleData(); load(); }}>
            Add example data
          </button>
        </div>
      )}
    </section>
  );
}

function countStreak(logs, todayStr) {
  const dates = new Set(logs.map((l) => l.log_date));
  let n = 0;
  const d = new Date(todayStr + 'T00:00:00');
  if (!dates.has(todayStr)) d.setDate(d.getDate() - 1);
  while (dates.has(toDateStr(d))) {
    n += 1;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

export function formatDate(str, opts = { weekday: 'short', day: 'numeric', month: 'short' }) {
  return new Date(str + 'T00:00:00').toLocaleDateString(undefined, opts);
}
