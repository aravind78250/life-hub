const W = 640, H = 250, L = 62, R = 16, T = 16, B = 32;
const fmt = (v) => Math.round(v).toLocaleString("en-IN");

/**
 * points: [{ label, value, lo?, hi?, tip }]
 * If lo and hi are given, a thick bar shows the lowest-to-highest range for that point.
 */
export default function PriceChart({ points, ariaLabel }) {
  if (!points.length) return null;

  const all = points.flatMap((p) => [p.lo ?? p.value, p.hi ?? p.value]);
  let min = Math.min(...all);
  let max = Math.max(...all);
  if (min === max) { min -= 1; max += 1; }
  const pad = (max - min) * 0.15;
  const lo = min - pad;
  const hi = max + pad;

  const n = points.length;
  const x = (i) => (n === 1 ? (L + W - R) / 2 : L + (i * (W - L - R)) / (n - 1));
  const y = (v) => T + ((hi - v) * (H - T - B)) / (hi - lo);

  const grid = [0, 1, 2, 3, 4].map((i) => lo + ((hi - lo) * i) / 4);
  const step = Math.ceil(n / 7);
  const line = points.map((p, i) => `${i ? "L" : "M"}${x(i)},${y(p.value)}`).join(" ");
  const area = n > 1 ? `${line} L${x(n - 1)},${H - B} L${x(0)},${H - B} Z` : null;

  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={ariaLabel}>
      <defs>
        <linearGradient id="goldFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" style={{ stopColor: "var(--amber)", stopOpacity: 0.35 }} />
          <stop offset="100%" style={{ stopColor: "var(--amber)", stopOpacity: 0 }} />
        </linearGradient>
      </defs>

      {grid.map((v) => (
        <g key={v}>
          <line className="chart-grid" x1={L} x2={W - R} y1={y(v)} y2={y(v)} />
          <text className="chart-axis" x={L - 8} y={y(v) + 4} textAnchor="end">{fmt(v)}</text>
        </g>
      ))}

      {area && <path d={area} fill="url(#goldFill)" />}

      {points.map((p, i) =>
        p.lo != null && p.hi != null ? (
          <line key={`r${i}`} className="chart-range" x1={x(i)} x2={x(i)} y1={y(p.hi)} y2={y(p.lo)} />
        ) : null
      )}

      {n > 1 && <path className="chart-line" d={line} />}

      {points.map((p, i) => (
        <circle key={i} className="chart-dot" cx={x(i)} cy={y(p.value)} r={4}>
          <title>{p.tip}</title>
        </circle>
      ))}

      {points.map((p, i) =>
        i % step === 0 ? (
          <text key={`l${i}`} className="chart-axis" x={x(i)} y={H - 10} textAnchor="middle">{p.label}</text>
        ) : null
      )}
    </svg>
  );
}
