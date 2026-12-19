import { useEffect, useState } from "react";
import { api } from "../api";
import "./gold.css";

const inr = (n) =>
  n == null ? "N/A" : "₹" + Number(n).toLocaleString("en-IN", { maximumFractionDigits: 0 });

export default function Gold() {
  const [gold, setGold] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    setError("");
    try {
      setGold(await api("/gold"));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    const id = setInterval(load, 30 * 60 * 1000); // check every 30 min (server caches anyway)
    return () => clearInterval(id);
  }, []);

  const up = gold?.change_percent > 0;

  return (
    <section className="card gold">
      <div className="gold-title">
        <h2>Gold rate</h2>
        <button className="link" onClick={load} disabled={loading}>↻ Refresh</button>
      </div>

      {loading && !gold && <p className="muted">Loading...</p>}
      {error && <p className="error">{error}</p>}

      {gold && (
        <>
          <div className="gold-main">
            <div className="gold-big">{inr(gold.per_gram_24k)}</div>
            <div className="muted">per gram · 24K</div>
            {gold.change_percent != null && (
              <div className={up ? "up" : "down"}>
                {up ? "▲" : "▼"} {Math.abs(gold.change_percent).toFixed(2)}% today
              </div>
            )}
          </div>

          <table className="gold-table">
            <tbody>
              <tr><td>22K · 1 gram</td><td>{inr(gold.per_gram_22k)}</td></tr>
              <tr><td>22K · 8 grams</td><td>{inr(gold.per_gram_22k * 8)}</td></tr>
              <tr><td>18K · 1 gram</td><td>{inr(gold.per_gram_18k)}</td></tr>
            </tbody>
          </table>

          {gold.stale && (
            <p className="error">Live price unavailable. Showing the last saved price.</p>
          )}
          <p className="muted small">
            Updated {new Date(gold.fetched_at * 1000).toLocaleTimeString()}. Based on the
            international gold price, so jeweller rates will differ (duty, GST, making charges).
          </p>
        </>
      )}
    </section>
  );
}
