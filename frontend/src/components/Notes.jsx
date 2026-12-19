import { useEffect, useState } from "react";
import { api } from "../api";
import "./notes.css";

function noteDate(createdAt) {
  if (!createdAt) return "";
  // The server stores UTC time without a time zone marker
  return new Date(createdAt + "Z").toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

/**
 * Without props it shows all notes.
 * With topic="gold" it shows only gold notes, and new notes are saved under that topic.
 */
export default function Notes({
  topic = null,
  heading = "Notes",
  titlePlaceholder = "Title",
  bodyPlaceholder = "Write something...",
}) {
  const [notes, setNotes] = useState([]);
  const [form, setForm] = useState({ title: "", content: "" });
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ title: "", content: "" });
  const [error, setError] = useState("");

  async function load(q = search) {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (topic) params.set("topic", topic);
    const qs = params.toString();
    try {
      setNotes(await api(`/notes${qs ? `?${qs}` : ""}`));
    } catch (e) { setError(e.message); }
  }

  // Wait a moment after typing before searching
  useEffect(() => {
    const timer = setTimeout(() => load(search), 250);
    return () => clearTimeout(timer);
  }, [search, topic]);

  async function add(e) {
    e.preventDefault();
    if (!form.title.trim()) return;
    setError("");
    try {
      await api("/notes", {
        method: "POST",
        body: { title: form.title.trim(), content: form.content, topic: topic || "general" },
      });
      setForm({ title: "", content: "" });
      load();
    } catch (err) { setError(err.message); }
  }

  function startEdit(n) {
    setEditingId(n.id);
    setEditForm({ title: n.title, content: n.content || "" });
  }

  async function saveEdit(n) {
    if (!editForm.title.trim()) return;
    setError("");
    try {
      await api(`/notes/${n.id}`, {
        method: "PUT",
        body: { title: editForm.title.trim(), content: editForm.content, topic: n.topic || "general" },
      });
      setEditingId(null);
      load();
    } catch (err) { setError(err.message); }
  }

  async function remove(id) {
    try {
      await api(`/notes/${id}`, { method: "DELETE" });
      load();
    } catch (err) { setError(err.message); }
  }

  return (
    <section className="card">
      <h2>{heading}</h2>

      <input placeholder="Search notes..." value={search} aria-label="Search notes"
        onChange={(e) => setSearch(e.target.value)} />

      <form onSubmit={add}>
        <input placeholder={titlePlaceholder} value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })} />
        <textarea placeholder={bodyPlaceholder} rows={3} value={form.content}
          onChange={(e) => setForm({ ...form, content: e.target.value })} />
        <button type="submit">Save note</button>
      </form>

      {error && <p className="error">{error}</p>}

      {notes.map((n) =>
        editingId === n.id ? (
          <div key={n.id} className="note note-edit">
            <input value={editForm.title} autoFocus aria-label="Note title"
              onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} />
            <textarea rows={4} value={editForm.content} aria-label="Note content"
              onChange={(e) => setEditForm({ ...editForm, content: e.target.value })} />
            <div className="edit-actions">
              <button onClick={() => saveEdit(n)}>Save changes</button>
              <button className="secondary" onClick={() => setEditingId(null)}>Cancel</button>
            </div>
          </div>
        ) : (
          <div key={n.id} className="note">
            <div className="note-head">
              <strong>{n.title}</strong>
              <div className="note-actions">
                <button className="link" onClick={() => startEdit(n)}>Edit</button>
                <button className="link" onClick={() => remove(n.id)} aria-label="Delete note">✕</button>
              </div>
            </div>
            <span className="note-date">{noteDate(n.created_at)}</span>
            {!topic && n.topic && n.topic !== "general" && <span className="topic-tag">{n.topic}</span>}
            <p>{n.content}</p>
          </div>
        )
      )}

      {notes.length === 0 && (
        <p className="empty">{search ? "No notes match your search." : "No notes yet. Write your first one above."}</p>
      )}
    </section>
  );
}
