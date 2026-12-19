import { useEffect, useState } from "react";
import { api } from "../api";
import "./todos.css";

const EMPTY_FORM = { title: "", priority: "medium", due_date: "", due_time: "" };

function todayString() {
  return new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD in the user's time zone
}

function nowString() {
  const d = new Date();
  const time = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false });
  return `${d.toLocaleDateString("en-CA")}T${time}`;
}

function formatTime(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

function dueInfo(dueDate, dueTime, isDone) {
  if (!dueDate) return null;
  const today = todayString();
  const hhmm = dueTime ? dueTime.slice(0, 5) : null;
  const [y, m, d] = dueDate.split("-").map(Number);
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);

  let day = new Date(y, m - 1, d).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  if (dueDate === today) day = "Today";
  else if (dueDate === tomorrow.toLocaleDateString("en-CA")) day = "Tomorrow";
  const time = hhmm ? formatTime(hhmm) : "";

  const overdue = !isDone && (hhmm ? `${dueDate}T${hhmm}` < nowString() : dueDate < today);
  if (overdue) {
    const when = [dueDate === today ? "" : day, time].filter(Boolean).join(" ");
    return { label: when ? `Overdue, ${when}` : "Overdue", tone: "overdue" };
  }
  return {
    label: [day, time].filter(Boolean).join(", "),
    tone: !isDone && dueDate === today ? "today" : "",
  };
}

function dueKey(t) {
  return t.due_date ? `${t.due_date}T${t.due_time ? t.due_time.slice(0, 5) : "23:59"}` : null;
}

// Unfinished first, then earliest due, then newest
function sortTodos(list) {
  return [...list].sort((a, b) => {
    if (a.is_done !== b.is_done) return a.is_done ? 1 : -1;
    const ka = dueKey(a);
    const kb = dueKey(b);
    if (ka !== kb) {
      if (!ka) return 1;
      if (!kb) return -1;
      return ka < kb ? -1 : 1;
    }
    return b.id - a.id;
  });
}

function body(t, overrides = {}) {
  return {
    title: t.title,
    priority: t.priority,
    due_date: t.due_date || null,
    due_time: t.due_date && t.due_time ? t.due_time.slice(0, 5) : null,
    is_done: t.is_done ?? false,
    ...overrides,
  };
}

function ScheduleFields({ value, onChange }) {
  return (
    <div className="todo-add-row">
      <select value={value.priority} aria-label="Priority"
        onChange={(e) => onChange({ ...value, priority: e.target.value })}>
        <option value="low">Low</option>
        <option value="medium">Medium</option>
        <option value="high">High</option>
      </select>
      <input type="date" value={value.due_date} aria-label="Due date"
        onChange={(e) => onChange({ ...value, due_date: e.target.value, due_time: e.target.value ? value.due_time : "" })} />
      <input type="time" value={value.due_time} aria-label="Reminder time"
        disabled={!value.due_date} title={value.due_date ? "Reminder time" : "Pick a date first"}
        onChange={(e) => onChange({ ...value, due_time: e.target.value })} />
    </div>
  );
}

export default function Todos() {
  const [todos, setTodos] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [filter, setFilter] = useState("all");
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState(EMPTY_FORM);
  const [error, setError] = useState("");

  async function load() {
    try { setTodos(await api("/todos")); } catch (e) { setError(e.message); }
  }
  useEffect(() => { load(); }, []);

  async function add(e) {
    e.preventDefault();
    if (!form.title.trim()) return;
    setError("");
    try {
      await api("/todos", { method: "POST", body: body(form, { title: form.title.trim() }) });
      setForm(EMPTY_FORM);
      load();
    } catch (err) { setError(err.message); }
  }

  async function toggle(t) {
    try {
      await api(`/todos/${t.id}`, { method: "PUT", body: body(t, { is_done: !t.is_done }) });
      load();
    } catch (err) { setError(err.message); }
  }

  function startEdit(t) {
    setEditingId(t.id);
    setEditForm({
      title: t.title,
      priority: t.priority,
      due_date: t.due_date || "",
      due_time: t.due_time ? t.due_time.slice(0, 5) : "",
    });
  }

  async function saveEdit(t) {
    if (!editForm.title.trim()) return;
    setError("");
    try {
      await api(`/todos/${t.id}`, {
        method: "PUT",
        body: body(editForm, { title: editForm.title.trim(), is_done: t.is_done }),
      });
      setEditingId(null);
      load();
    } catch (err) { setError(err.message); }
  }

  async function remove(id) {
    try {
      await api(`/todos/${id}`, { method: "DELETE" });
      load();
    } catch (err) { setError(err.message); }
  }

  const active = todos.filter((t) => !t.is_done).length;
  const counts = { all: todos.length, active, done: todos.length - active };
  const visible = sortTodos(
    todos.filter((t) => filter === "all" || (filter === "active" ? !t.is_done : t.is_done))
  );

  return (
    <section className="card">
      <h2>To-do</h2>

      <form onSubmit={add} className="todo-add">
        <input placeholder="What needs doing?" value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })} />
        <ScheduleFields value={form} onChange={setForm} />
        <div className="edit-actions" style={{ marginTop: 8 }}>
          <button type="submit">Add task</button>
        </div>
      </form>

      {error && <p className="error">{error}</p>}

      <div className="tabs" role="tablist">
        {[["all", "All"], ["active", "Active"], ["done", "Done"]].map(([key, label]) => (
          <button key={key} role="tab" aria-selected={filter === key}
            className={`tab ${filter === key ? "active" : ""}`} onClick={() => setFilter(key)}>
            {label}<span className="count">{counts[key]}</span>
          </button>
        ))}
      </div>

      <ul>
        {visible.map((t) => {
          if (editingId === t.id) {
            return (
              <li key={t.id} className="editing">
                <input value={editForm.title} autoFocus aria-label="Task title"
                  onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} />
                <ScheduleFields value={editForm} onChange={setEditForm} />
                <div className="edit-actions">
                  <button onClick={() => saveEdit(t)}>Save changes</button>
                  <button className="secondary" onClick={() => setEditingId(null)}>Cancel</button>
                </div>
              </li>
            );
          }

          const due = dueInfo(t.due_date, t.due_time, t.is_done);
          return (
            <li key={t.id} className={t.is_done ? "done" : ""}>
              <input type="checkbox" checked={t.is_done} onChange={() => toggle(t)}
                aria-label={`Mark "${t.title}" as done`} />
              <div className="todo-main">
                <span className="todo-title">{t.title}</span>
                {due && <small className={`due ${due.tone}`}>{due.label}</small>}
              </div>
              <small className={`pill ${t.priority}`}>{t.priority}</small>
              <button className="link" onClick={() => startEdit(t)}>Edit</button>
              <button className="link" onClick={() => remove(t.id)} aria-label="Delete task">✕</button>
            </li>
          );
        })}
      </ul>

      {visible.length === 0 && (
        <p className="empty">
          {todos.length === 0 ? "No tasks yet. Add your first one above." : "Nothing in this list."}
        </p>
      )}
    </section>
  );
}
