import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import Icon from "../components/Icon.jsx";
import { NAV } from "../components/nav.js";

function greetingFor(hour) {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default function Home() {
  const [live, setLive] = useState({});
  const now = new Date();
  const firstName = (localStorage.getItem("name") || "").split(" ")[0];
  const today = now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });

  useEffect(() => {
    const set = (key, value) => setLive((prev) => ({ ...prev, [key]: value }));
    const todayStr = new Date().toLocaleDateString("en-CA");

    api("/todos").then((list) => {
      const open = list.filter((t) => !t.is_done);
      const dueToday = open.filter((t) => t.due_date === todayStr).length;
      const overdue = open.filter((t) => t.due_date && t.due_date < todayStr).length;
      const parts = [`${open.length} open`];
      if (dueToday) parts.push(`${dueToday} due today`);
      if (overdue) parts.push(`${overdue} overdue`);
      set("/todos", parts.join(", "));
    }).catch(() => {});

    api("/notes").then((list) => {
      set("/notes", `${list.length} note${list.length === 1 ? "" : "s"}`);
    }).catch(() => {});

    api("/gold").then((g) => {
      const price = "₹" + Math.round(g.per_gram_24k).toLocaleString("en-IN");
      set("/gold", `${price} per gram (24K)`);
    }).catch(() => {});
  }, []);

  return (
    <div>
      <div className="hello">
        <h1>{greetingFor(now.getHours())}, {firstName}</h1>
        <p>{today}</p>
      </div>

      <div className="home-grid">
        {NAV.filter((item) => item.to !== "/").map((item) => (
          <Link key={item.to} to={item.to} className="tile" style={{ "--accent": item.accent }}>
            <span className="tile-icon"><Icon name={item.icon} /></span>
            <h2>{item.label}</h2>
            <p className="muted">{item.blurb}</p>
            <p className="live">{live[item.to] || "\u00A0"}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
