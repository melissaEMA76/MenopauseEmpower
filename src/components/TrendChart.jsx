import { useRef, useState } from 'react';

// One measure over time: 2px line, light area wash, hairline grid,
// end-value label, and a crosshair tooltip on hover/touch.
const W = 340;
const H = 160;
const PAD = { top: 12, right: 28, bottom: 24, left: 24 };

export default function TrendChart({ field, logs, days }) {
  const svgRef = useRef(null);
  const [hover, setHover] = useState(null);

  const end = new Date();
  end.setHours(0, 0, 0, 0);
  const start = new Date(end);
  start.setDate(start.getDate() - (days - 1));
  const dayMs = 86400000;
  const span = Math.max(1, days - 1);

  const points = logs
    .filter((l) => l[field.key] !== null && l[field.key] !== undefined)
    .map((l) => {
      const t = new Date(l.log_date + 'T00:00:00');
      return { date: l.log_date, idx: Math.round((t - start) / dayMs), value: Number(l[field.key]) };
    })
    .filter((p) => p.idx >= 0 && p.idx <= span);

  const maxData = Math.max(0, ...points.map((p) => p.value));
  const yMax = field.max ? niceMax(Math.max(maxData, 4)) : 10;
  const ticks = [0, yMax / 2, yMax];

  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const x = (idx) => PAD.left + (idx / span) * plotW;
  const y = (v) => PAD.top + plotH - (v / yMax) * plotH;

  // Break the line where days were missed, so gaps read as gaps.
  const segments = [];
  points.forEach((p, i) => {
    if (i === 0 || p.idx - points[i - 1].idx > 1) segments.push([p]);
    else segments[segments.length - 1].push(p);
  });

  const last = points[points.length - 1];
  const xLabels = [0, Math.round(span / 2), span].map((i) => {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    return { idx: i, label: d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) };
  });

  function handleMove(evt) {
    const rect = svgRef.current.getBoundingClientRect();
    const clientX = evt.touches ? evt.touches[0].clientX : evt.clientX;
    const px = ((clientX - rect.left) / rect.width) * W;
    const idx = Math.round(((px - PAD.left) / plotW) * span);
    if (idx < 0 || idx > span || !points.length) return setHover(null);
    let nearest = points[0];
    for (const p of points) if (Math.abs(p.idx - idx) < Math.abs(nearest.idx - idx)) nearest = p;
    setHover(nearest);
  }

  if (!points.length) {
    return <p className="muted small chart-empty">No entries in this period yet.</p>;
  }

  return (
    <div className="chart-wrap">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="chart"
        role="img"
        aria-label={`${field.label} over the last ${days} days. Latest value ${last.value}.`}
        onMouseMove={handleMove}
        onMouseLeave={() => setHover(null)}
        onTouchStart={handleMove}
        onTouchMove={handleMove}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} className="grid" />
            <text x={PAD.left - 8} y={y(t)} className="axis" textAnchor="end" dominantBaseline="middle">{fmt(t)}</text>
          </g>
        ))}
        {xLabels.map((l, i) => (
          <text
            key={l.idx}
            x={x(l.idx)}
            y={H - 6}
            className="axis"
            textAnchor={i === 0 ? 'start' : i === 2 ? 'end' : 'middle'}
          >
            {l.label}
          </text>
        ))}

        {segments.map((seg, i) => (
          <g key={i}>
            {seg.length > 1 && (
              <path
                className="area"
                d={`M${x(seg[0].idx)},${y(0)} ` + seg.map((p) => `L${x(p.idx)},${y(p.value)}`).join(' ') + ` L${x(seg[seg.length - 1].idx)},${y(0)} Z`}
              />
            )}
            {seg.length > 1 ? (
              <path className="line" d={seg.map((p, j) => `${j ? 'L' : 'M'}${x(p.idx)},${y(p.value)}`).join(' ')} />
            ) : (
              <circle className="dot" cx={x(seg[0].idx)} cy={y(seg[0].value)} r="3" />
            )}
          </g>
        ))}

        <circle className="end-dot" cx={x(last.idx)} cy={y(last.value)} r="4.5" />
        <text x={x(last.idx) + 9} y={y(last.value)} className="end-label" dominantBaseline="middle">{last.value}</text>

        {hover && (
          <g pointerEvents="none">
            <line x1={x(hover.idx)} x2={x(hover.idx)} y1={PAD.top} y2={PAD.top + plotH} className="crosshair" />
            <circle className="end-dot" cx={x(hover.idx)} cy={y(hover.value)} r="5" />
          </g>
        )}
      </svg>
      {hover && (
        <div
          className="tooltip"
          style={{ left: `${(x(hover.idx) / W) * 100}%`, top: `${(y(hover.value) / H) * 100}%` }}
        >
          <div className="tooltip-date">
            {new Date(hover.date + 'T00:00:00').toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}
          </div>
          <div><strong>{hover.value}</strong> {field.max ? '' : '/ 10'}</div>
        </div>
      )}
    </div>
  );
}

function niceMax(v) {
  for (const step of [4, 6, 8, 10, 12, 16, 20, 30]) if (v <= step) return step;
  return Math.ceil(v / 10) * 10;
}

function fmt(n) {
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

