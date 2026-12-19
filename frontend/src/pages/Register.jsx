import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api";

export default function Register() {
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const navigate = useNavigate();

  async function submit(e) {
    e.preventDefault();
    setError("");
    try {
      const data = await api("/auth/register", { method: "POST", body: form });
      localStorage.setItem("token", data.access_token);
      localStorage.setItem("name", data.name);
      navigate("/");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="auth-shell">
      <div className="brand"><span className="brand-mark" />Life Hub</div>
      <div className="auth-box">
        <h1>Create your account</h1>
        <p className="muted">It takes less than a minute.</p>
        <form onSubmit={submit}>
          <input placeholder="Name" required value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input placeholder="Email" type="email" required value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <input placeholder="Password (at least 6 characters)" type="password" required minLength={6}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })} />
          {error && <p className="error">{error}</p>}
          <button type="submit">Create account</button>
        </form>
        <p className="switch">Already registered? <Link to="/login">Log in</Link></p>
      </div>
    </div>
  );
}
