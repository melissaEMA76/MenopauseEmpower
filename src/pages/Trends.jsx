import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { listLogs, toDateStr } from '../lib/api.js';
import { ALL_FIELDS } from '../lib/symptoms.js';
import TrendChart from '../components/TrendChart.jsx';
import { formatDate } from './Today.jsx';

const RANGES = [7, 30, 90];

export default function Trends() {
  const [days, setDays] = useState(30);
  const [allLogs, setAllLogs] = useState(null);
  const [showTable, setShowTable] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    listLogs(180).then(setAllLogs).catch((e) => setError(e.message));
  }, []);

  if (error) return <p className="error">{error}</p>;
  if (!allLogs) return <div className="page-loading">Loading…</div>;

  const cutoff = shift(-(days - 1));
  const prevCutoff = shift(-(2 * days - 1));
  const logs = allLogs.filter((l) => l.log_date >= cutoff);
  const prevLogs = allLogs.filter((l) => l.log_date >= prevCutoff && l.log_date < cutoff);

  return (
    <section>
      <div className="page-head">
        <div>
          <h1>Your trends</h1>
          <p className="muted">
            {logs.length} {logs.length === 1 ? 'entry' : 'entries'} in the last {days} days.
          </p>
        </div>
        <div className="head-actions no-print">
          <div className="segmented" role="group" aria-label="Time range">
            {RANGES.map((r) => (
              <button key={r} className={r === days ? 'on' : ''} aria-pressed={r === days} onClick={() => setDays(r)}>
                {r} days
              </button>
            ))}
          </div>
          <button className="btn btn-secondary" onClick={() => window.print()}>Print for my appointment</button>
        </div>
      </div>

      {logs.length === 0 ? (
        <div className="card">
          <p>No entries yet in this period. <Link to="/app">Log today</Link> and your charts will start here.</p>
        </div>
      ) : (
        <>
          <div className="charts">
            {ALL_FIELDS.map((f) => (
              <div key={f.key} className="card chart-card">
                <div className="chart-head">
                  <h2 className="card-title">{f.label}</h2>
                  <Summary field={f} logs={logs} prevLogs={prevLogs} days={days} />
                </div>
                <TrendChart field={f} logs={logs} days={days} />
              </div>
            ))}
          </div>

          <div className="card">
            <button className="link-button no-print" onClick={() => setShowTable((s) => !s)} aria-expanded={showTable}>
              {showTable ? 'Hide' : 'Show'} all entries as a table
            </button>
            {showTable && <LogTable logs={logs} />}
          </div>
        </>
      )}
    </section>
  );
}

function Summary({ field, logs, prevLogs, days }) {
  const avg = mean(logs.map((l) => l[field.key]));
  const prev = mean(prevLogs.map((l) => l[field.key]));
  const unit = field.max ? ' a day' : ' / 10';
  let change = null;
  if (prev !== null && avg !== null) {
    const diff = avg - prev;
    if (Math.abs(diff) < 0.3) change = 'About the same as the previous period';
    else {
      const better = field.goodHigh ? diff > 0 : diff < 0;
      change = `${diff > 0 ? 'Up' : 'Down'} ${Math.abs(diff).toFixed(1)} on the previous ${days} days (${better ? 'better' : 'worse'})`;
    }
  }
  return (
    <div className="summary">
      <span className="summary-num">{avg === null ? '–' : avg.toFixed(1)}</span>
      <span className="muted small"> average{unit}</span>
      {change && <div className="muted small">{change}</div>}
    </div>
  );
}

function LogTable({ logs }) {
  const rows = [...logs].reverse();
  return (
    <div className="table-scroll">
      <table className="log-table">
        <thead>
          <tr>
            <th scope="col">Date</th>
            {ALL_FIELDS.map((f) => <th key={f.key} scope="col">{f.label}</th>)}
            <th scope="col">Bleeding</th>
            <th scope="col">Notes</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((l) => (
            <tr key={l.log_date}>
              <th scope="row">{formatDate(l.log_date)}</th>
              {ALL_FIELDS.map((f) => <td key={f.key}>{l[f.key]}</td>)}
              <td>{l.bleeding ? 'Yes' : ''}</td>
              <td className="notes-cell">{l.notes}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function mean(values) {
  const v = values.filter((n) => n !== null && n !== undefined);
  if (!v.length) return null;
  return v.reduce((a, b) => a + Number(b), 0) / v.length;
}

function shift(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return toDateStr(d);
}
