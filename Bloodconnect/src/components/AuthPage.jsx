import React, { useState } from "react";
import { api, setToken } from "../api";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export default function AuthPage({ onLogin }) {
  const [mode, setMode] = useState("login");
  const [error, setError] = useState("");

  // Login state
  const [lEmail, setLEmail] = useState("");
  const [lPass, setLPass] = useState("");
  const [showLPass, setShowLPass] = useState(false);

  // Register state
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showRPass, setShowRPass] = useState(false);
  const [role, setRole] = useState("requester");
  const [bloodGroup, setBloodGroup] = useState("O+");
  const [city, setCity] = useState("");
  const [contact, setContact] = useState("");

  async function handleLogin(e) {
    e.preventDefault();
    setError("");
    try {
      const data = await api("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: lEmail, password: lPass })
      });
      setToken(data.token);
      onLogin(data.user);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleRegister(e) {
    e.preventDefault();
    setError("");
    try {
      const data = await api("/auth/register", {
        method: "POST",
        body: JSON.stringify({ name, email, password, role, bloodGroup, city, contact })
      });
      setToken(data.token);
      onLogin(data.user);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="auth-center">
      <div className="auth-card">
        <div className="auth-tabs">
          <button
            type="button"
            className={mode === "login" ? "active" : ""}
            onClick={() => { setMode("login"); setError(""); }}
          >
            Login
          </button>
          <button
            type="button"
            className={mode === "register" ? "active" : ""}
            onClick={() => { setMode("register"); setError(""); }}
          >
            Register
          </button>
        </div>

        <div className="auth-body">
          {error && <div className="error">{error}</div>}

          {mode === "login" ? (
            <form onSubmit={handleLogin} autoComplete="off">
              <div className="form-group">
                <label>Email</label>
                <input type="email" value={lEmail} onChange={(e) => setLEmail(e.target.value)} autoComplete="off" required />
              </div>
              <div className="form-group">
                <label>Password</label>
                <div className="pass-wrap">
                  <input
                    type={showLPass ? "text" : "password"}
                    value={lPass}
                    onChange={(e) => setLPass(e.target.value)}
                    autoComplete="new-password"
                    required
                  />
                  <button
                    type="button"
                    className="pass-toggle"
                    onClick={() => setShowLPass(!showLPass)}
                  >
                    {showLPass ? "Hide" : "Show"}
                  </button>
                </div>
              </div>
              <button type="submit" style={{ width: "100%", marginTop: 6 }}>Login</button>
            </form>
          ) : (
            <form onSubmit={handleRegister} autoComplete="off">
              <div className="form-group">
                <label>Full Name</label>
                <input value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div className="form-group">
                <label>Email</label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="off" required />
              </div>
              <div className="form-group">
                <label>Password</label>
                <div className="pass-wrap">
                  <input
                    type={showRPass ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="new-password"
                    required
                  />
                  <button
                    type="button"
                    className="pass-toggle"
                    onClick={() => setShowRPass(!showRPass)}
                  >
                    {showRPass ? "Hide" : "Show"}
                  </button>
                </div>
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label>Role</label>
                  <select value={role} onChange={(e) => setRole(e.target.value)}>
                    <option value="requester">Requester</option>
                    <option value="donor">Donor</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Blood Group</label>
                  <select value={bloodGroup} onChange={(e) => setBloodGroup(e.target.value)}>
                    {BLOOD_GROUPS.map((bg) => <option key={bg} value={bg}>{bg}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label>City / Area</label>
                  <input value={city} onChange={(e) => setCity(e.target.value)} required />
                </div>
                <div className="form-group">
                  <label>Phone / Contact</label>
                  <input value={contact} onChange={(e) => setContact(e.target.value)} required />
                </div>
              </div>
              <button type="submit" style={{ width: "100%", marginTop: 6 }}>Register</button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
