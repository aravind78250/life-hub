import { useEffect } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import Icon from "./Icon.jsx";
import Reminders from "./Reminders.jsx";
import { NAV } from "./nav.js";
import "./pages.css";

export default function Layout() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const name = localStorage.getItem("name") || "";

  // Start each page at the top
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);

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
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              aria-label={item.label}
              style={{ "--accent": item.accent }}
              className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
            >
              <Icon name={item.icon} />
              <span className="label">{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="side-user">
          <span className="avatar">{name.charAt(0).toUpperCase()}</span>
          <span className="who">{name}</span>
          <button className="logout" onClick={logout} aria-label="Log out" title="Log out">
            <Icon name="logout" />
          </button>
        </div>
      </aside>

      <div className="content">
        {/* Reminders keep working on every page; the banner only shows where it is useful */}
        <Reminders showBar={pathname === "/" || pathname.startsWith("/todos")} />
        <Outlet />
      </div>
    </div>
  );
}
