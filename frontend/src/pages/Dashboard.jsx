import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Todos from "../components/Todos.jsx";
import Notes from "../components/Notes.jsx";
import Movies from "../components/Movies.jsx";
import Gold from "../components/Gold.jsx";
import Cricket from "../components/Cricket.jsx";
import Reminders from "../components/Reminders.jsx";

const ICONS = {
  home: <><path d="M3 11l9-8 9 8" /><path d="M5 10v10h14V10" /></>,
  todos: <><circle cx="12" cy="12" r="9" /><path d="M8 12.5l3 3 5-6" /></>,
  notes: <><path d="M6 3h9l4 4v14H6z" /><path d="M9 12h7M9 16h7" /></>,
  gold: <><path d="M6 4h12l3 5-9 11L3 9z" /><path d="M3 9h18" /></>,
  cricket: <><circle cx="12" cy="12" r="8.5" /><path d="M7 5.5c2.5 3 2.5 10 0 13M17 5.5c-2.5 3-2.5 10 0 13" /></>,
  movies: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M8 4v16M16 4v16M3 9h5M3 15h5M16 9h5M16 15h5" /></>,
  logout: <><path d="M9 4H5v16h4" /><path d="M16 8l4 4-4 4M20 12H9" /></>,
};

function Icon({ name }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true">{ICONS[name]}</svg>;
}

const NAV = [
  { id: "top", label: "Home", icon: "home", accent: "#8b6cff" },
  { id: "todos", label: "To-do", icon: "todos", accent: "#8b6cff" },
  { id: "notes", label: "Notes", icon: "notes", accent: "#8b6cff" },
  { id: "gold", label: "Gold", icon: "gold", accent: "#ffb454" },
  { id: "cricket", label: "Cricket", icon: "cricket", accent: "#2dd4bf" },
  { id: "movies", label: "Movies", icon: "movies", accent: "#ff6b9a" },
];

function greetingFor(hour) {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [active, setActive] = useState("top");
  const now = new Date();
  const name = localStorage.getItem("name") || "";
  const firstName = name.split(" ")[0];
  const today = now.toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  function go(id) {
    setActive(id);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function logout() {
    localStorage.clear();
    navigate("/login");
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark" />
          Life Hub
        </div>

        <nav className="nav">
          {NAV.map((item) => (
            <button
              key={item.id}
              className={`nav-item ${active === item.id ? "active" : ""}`}
              style={{ "--accent": item.accent }}
              onClick={() => go(item.id)}
              aria-label={item.label}
            >
              <Icon name={item.icon} />
              <span className="label">{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="side-user">
          <span className="avatar">{firstName.charAt(0).toUpperCase()}</span>
          <span className="who">{name}</span>
          <button className="logout" onClick={logout} aria-label="Log out" title="Log out">
            <Icon name="logout" />
          </button>
        </div>
      </aside>

      <div className="content" id="top">
        <div className="hello">
          <h1>{greetingFor(now.getHours())}, {firstName}</h1>
          <p>{today}</p>
        </div>

        <Reminders />

        <main className="board">
          <div className="slot" id="gold"><Gold /></div>
          <div className="slot" id="cricket"><Cricket /></div>
          <div className="slot" id="todos"><Todos /></div>
          <div className="slot" id="notes"><Notes /></div>
          <div className="slot slot-wide" id="movies"><Movies /></div>
        </main>
      </div>
    </div>
  );
}
