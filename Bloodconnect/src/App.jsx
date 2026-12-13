import React, { useEffect, useState } from "react";
import { api, getToken, setToken } from "./api";
import LoadingPage from "./components/LoadingPage";
import AuthPage from "./components/AuthPage";
import RequesterDashboard from "./components/RequesterDashboard";
import DonorDashboard from "./components/DonorDashboard";
import AdminDashboard from "./components/AdminDashboard";

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const minSplash = new Promise((resolve) => setTimeout(resolve, 1300));
    const authCheck = getToken()
      ? api("/auth/me")
          .then((u) => setUser(u))
          .catch(() => setToken(null))
      : Promise.resolve();

    Promise.all([minSplash, authCheck]).finally(() => setLoading(false));
  }, []);

  function logout() {
    setToken(null);
    setUser(null);
  }

  if (loading) {
    return <LoadingPage />;
  }

  return (
    <div className="app-shell">
      <header>
        <div className="brand">
          <svg className="brand-icon" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path
              d="M32 6C32 6 12 28.5 12 42C12 53.0457 20.9543 60 32 60C43.0457 60 52 53.0457 52 42C52 28.5 32 6 32 6Z"
              fill="#E53935"
            />
            <path d="M25 38H39M32 31V45" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
          </svg>
          <div>
            Blood<span>Connect</span>
          </div>
        </div>
        {user && (
          <div className="user-bar">
            <div className="avatar-dot">{(user.name || "U").charAt(0).toUpperCase()}</div>
            <span>{user.name}</span>
            <span className="role-pill">{user.role}</span>
            <button className="outline small" onClick={logout}>Logout</button>
          </div>
        )}
      </header>

      {!user ? (
        <AuthPage onLogin={setUser} />
      ) : user.role === "requester" ? (
        <RequesterDashboard user={user} onUserUpdate={setUser} />
      ) : user.role === "donor" ? (
        <DonorDashboard user={user} onUserUpdate={setUser} />
      ) : (
        <AdminDashboard />
      )}
    </div>
  );
}
