import { useEffect, useRef, useState } from "react";
import { api } from "../api";
import "./reminders.css";

const supported = typeof window !== "undefined" && "Notification" in window;

// The browser's own local time, like 2026-12-17T14:30
function localNow() {
  const d = new Date();
  const date = d.toLocaleDateString("en-CA");
  const time = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false });
  return `${date}T${time}`;
}

function formatTime(t) {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

function showNotification(title, body, tag) {
  if (!supported || Notification.permission !== "granted") return;
  try {
    const n = new Notification(title, { body, tag });
    n.onclick = () => { window.focus(); n.close(); };
  } catch {
    // Some mobile browsers do not allow this constructor; the in-page alert still shows
  }
}

export default function Reminders({ showBar = true }) {
  const [permission, setPermission] = useState(supported ? Notification.permission : "unsupported");
  const [toasts, setToasts] = useState([]);
  const busy = useRef(false);

  async function check() {
    if (busy.current) return; // never run two checks at the same time
    busy.current = true;
    try {
      const due = await api(`/todos/due-now?now=${encodeURIComponent(localNow())}`);
      if (!due || due.length === 0) return;

      setToasts((prev) => {
        const known = new Set(prev.map((t) => t.id));
        return [...due.filter((t) => !known.has(t.id)), ...prev];
      });

      if (due.length > 3) {
        showNotification("Tasks due", `${due.length} tasks are due now`, "todo-batch");
      } else {
        due.forEach((t) =>
          showNotification("Task due", `${t.title} (${formatTime(t.due_time)})`, `todo-${t.id}`)
        );
      }
    } catch {
      // A network hiccup should not break the page; the next check tries again
    } finally {
      busy.current = false;
    }
  }

  useEffect(() => {
    check();
    const timer = setInterval(check, 30 * 1000);
    const onVisible = () => { if (document.visibilityState === "visible") check(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  async function enable() {
    const result = await Notification.requestPermission();
    setPermission(result);
    if (result === "granted") {
      showNotification("Reminders are on", "You will be notified when a task is due.", "reminders-on");
    }
  }

  function dismiss(id) {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }

  return (
    <>
      {showBar && permission === "default" && (
        <div className="reminder-bar">
          <span><strong>Reminders:</strong> get a notification when a task reaches its due time.</span>
          <button onClick={enable}>Turn on notifications</button>
        </div>
      )}
      {showBar && permission === "denied" && (
        <div className="reminder-bar">
          <span>Notifications are blocked in your browser. Reminders will still appear on this page.</span>
        </div>
      )}
      {showBar && permission === "granted" && (
        <div className="reminder-bar on">
          <span>Reminders are on. Keep this tab open to be notified.</span>
        </div>
      )}

      <div className="toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="toast" role="alert">
            <div className="toast-head">
              <strong>Task due</strong>
              <button className="link" onClick={() => dismiss(t.id)} aria-label="Dismiss reminder">✕</button>
            </div>
            <p>{t.title}</p>
            <span className="when">{formatTime(t.due_time)}</span>
          </div>
        ))}
      </div>
    </>
  );
}
