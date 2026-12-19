import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api";

export default function Login() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const navigate = useNavigate();

  async function submit(e) {
    e.preventDefault();
    setError("");
    try {
      const data = await api("/auth/login", { method: "POST", body: form });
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
        <h1>Welcome back</h1>
        <p className="muted">Log in to see your dashboard.</p>
        <form onSubmit={submit}>
          <input placeholder="Email" type="email" required value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <input placeholder="Password" type="password" required value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })} />
          {error && <p className="error">{error}</p>}
          <button type="submit">Log in</button>
        </form>
        <p className="switch">New here? <Link to="/register">Create an account</Link></p>
      </div>
    </div>
  );
}
