import { useEffect, useState } from "react";
import { api } from "../api";
import PriceChart from "./charts.jsx";
import "./goldstats.css";

const rupee = (v) => (v == null ? "N/A" : "₹" + Math.round(v).toLocaleString("en-IN"));
const pct = (v) => (v == null ? "N/A" : `${v > 0 ? "+" : ""}${v.toFixed(2)}%`);
const toneOf = (v) => (v > 0 ? "up" : v < 0 ? "down" : "");

function monthLabel(key, long) {
  const [y, m] = key.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString(
    "en-IN",
    long ? { month: "short", year: "numeric" } : { month: "short" }
  );
}

function dayLabel(key) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export default function GoldStats() {
  const [view, setView] = useState("monthly");
  const [karat, setKarat] = useState(24);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const offset = -new Date().getTimezoneOffset(); // minutes ahead of UTC
    const path =
      view === "monthly"
        ? `/gold/monthly?karat=${karat}&months=12&offset=${offset}`
        : `/gold/daily?karat=${karat}&days=30&offset=${offset}`;

    setLoading(true);
    setError("");
    api(path)
      .then((d) => { if (!cancelled) setData(d); })
      .catch((e) => { if (!cancelled) setError(e.message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [view, karat]);

  const rows = view === "monthly" ? data?.months : data?.days;
  const ready = Array.isArray(rows);

  let points = [];
  let summary = [];
  if (ready && rows.length > 0) {
    if (view === "monthly") {
      points = rows.map((r) => ({
        label: monthLabel(r.month, false),
        value: r.avg,
        lo: r.min,
        hi: r.max,
        tip: `${monthLabel(r.month, true)}: average ${rupee(r.avg)}, low ${rupee(r.min)}, high ${rupee(r.max)}`,
      }));
      const byAvg = [...rows].sort((a, b) => a.avg - b.avg);
      const latest = rows[rows.length - 1];
      summary = [
        { k: "Highest month", v: rupee(byAvg[byAvg.length - 1].avg), s: monthLabel(byAvg[byAvg.length - 1].month, true) },
        { k: "Lowest month", v: rupee(byAvg[0].avg), s: monthLabel(byAvg[0].month, true) },
        { k: "This month so far", v: pct(latest.change_percent), s: `${latest.samples} price points`, tone: toneOf(latest.change_percent) },
      ];
    } else {
      points = rows.map((r) => ({
        label: dayLabel(r.date),
        value: r.avg,
        tip: `${dayLabel(r.date)}: average ${rupee(r.avg)} (low ${rupee(r.min)}, high ${rupee(r.max)})`,
      }));
      const byAvg = [...rows].sort((a, b) => a.avg - b.avg);
      const first = rows[0].avg;
      const last = rows[rows.length - 1].avg;
      const change = first ? ((last - first) / first) * 100 : null;
      summary = [
        { k: "Highest day", v: rupee(byAvg[byAvg.length - 1].avg), s: dayLabel(byAvg[byAvg.length - 1].date) },
        { k: "Lowest day", v: rupee(byAvg[0].avg), s: dayLabel(byAvg[0].date) },
        { k: "Change over period", v: pct(change), s: `${rows.length} days with data`, tone: toneOf(change) },
      ];
    }
  }

  return (
    <section className="card">
      <div className="gs-head">
        <h2>Gold statistics</h2>
        <div className="gs-controls">
          <div className="gs-tabs" role="tablist" aria-label="Time range">
            {[["monthly", "Monthly"], ["daily", "Last 30 days"]].map(([key, label]) => (
              <button key={key} role="tab" aria-selected={view === key}
                className={`gs-tab ${view === key ? "active" : ""}`} onClick={() => setView(key)}>
                {label}
              </button>
            ))}
          </div>
          <div className="gs-tabs" role="tablist" aria-label="Purity">
            {[24, 22, 18].map((k) => (
              <button key={k} role="tab" aria-selected={karat === k}
                className={`gs-tab ${karat === k ? "active" : ""}`} onClick={() => setKarat(k)}>
                {k}K
              </button>
            ))}
          </div>
        </div>
      </div>

      <p className="muted small">Price per gram in rupees, from the prices this app has saved.</p>

      {error && <p className="error">{error}</p>}
      {loading && !ready && <p className="muted">Loading...</p>}

      {ready && rows.length === 0 && (
        <div className="gs-note">
          No saved prices in this range yet. A price is saved each time the gold rate refreshes
          (about every 2 hours while the app is in use), so statistics grow as you use it.
        </div>
      )}

      {ready && rows.length > 0 && (
        <>
          {data.total_samples < 10 && (
            <div className="gs-note">
              Only {data.total_samples} saved price{data.total_samples === 1 ? "" : "s"} so far, so the chart is
              still sparse. It fills in over the coming days and months.
            </div>
          )}

          <div className="gs-summary">
            {summary.map((s) => (
              <div key={s.k} className="gs-stat">
                <div className="k">{s.k}</div>
                <div className={`v ${s.tone || ""}`}>{s.v}</div>
                <div className="s">{s.s}</div>
              </div>
            ))}
          </div>

          <PriceChart
            points={points}
            ariaLabel={`${karat}K gold price per gram, ${view === "monthly" ? "monthly average" : "daily average"}`}
          />
          {view === "monthly" && (
            <p className="muted small">The dot is the monthly average. The bar behind it spans the lowest to highest price.</p>
          )}

          {view === "monthly" && (
            <div className="gs-table-wrap">
              <table className="gs-table">
                <thead>
                  <tr><th>Month</th><th>Average</th><th>Lowest</th><th>Highest</th><th>Change</th></tr>
                </thead>
                <tbody>
                  {[...rows].reverse().map((r) => (
                    <tr key={r.month}>
                      <td>{monthLabel(r.month, true)}</td>
                      <td>{rupee(r.avg)}</td>
                      <td>{rupee(r.min)}</td>
                      <td>{rupee(r.max)}</td>
                      <td className={toneOf(r.change_percent)}>{pct(r.change_percent)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </section>
  );
}
