import { useEffect, useState } from "react";
import { api } from "../api";
import "./cricket.css";

export default function Cricket() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    setError("");
    try {
      setData(await api("/cricket/live"));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    const id = setInterval(load, 15 * 60 * 1000); // matches the server cache time
    return () => clearInterval(id);
  }, []);

  return (
    <section className="card cricket">
      <div className="cricket-title">
        <h2>Cricket</h2>
        <button className="link" onClick={load} disabled={loading}>↻ Refresh</button>
      </div>

      {loading && !data && <p className="muted">Loading...</p>}
      {error && <p className="error">{error}</p>}
      {data?.stale && (
        <p className="error">Live data unavailable. Showing the last saved scores.</p>
      )}

      {data && data.matches.length === 0 && <p className="muted">No matches right now.</p>}

      {data?.matches.map((m) => (
        <div key={m.id} className="match">
          <div className="match-head">
            <span className={`badge ${m.state}`}>
              {m.state === "live" ? "● LIVE" : m.state === "finished" ? "RESULT" : "UPCOMING"}
            </span>
            {m.type && <span className="muted small">{m.type}</span>}
          </div>
          <div className="match-name">{m.name}</div>
          {m.scores.map((s, i) => (
            <div key={i} className="score-line">
              <span>{s.inning}</span>
              <strong>
                {s.runs}/{s.wickets} <small>({s.overs} ov)</small>
              </strong>
            </div>
          ))}
          <div className="muted small">{m.status}</div>
        </div>
      ))}

      {data && (
        <p className="muted small">
          Updated {new Date(data.fetched_at * 1000).toLocaleTimeString()}. Scores can be a few
          minutes behind the live game.
        </p>
      )}
    </section>
  );
}
