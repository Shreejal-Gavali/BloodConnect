import React, { useEffect, useState } from "react";
import { api } from "../api";
import MapView, { resolveCoords } from "./MapView";

export default function AdminDashboard() {
  const [tab, setTab] = useState("maps");
  const [requests, setRequests] = useState([]);
  const [donors, setDonors] = useState([]);
  const [users, setUsers] = useState([]);
  const [reports, setReports] = useState([]);
  const [err, setErr] = useState("");

  async function loadAll() {
    try {
      const [reqs, dnrs, usrs, reps] = await Promise.all([
        api("/requests"),
        api("/donors?available=all"),
        api("/users"),
        api("/reports")
      ]);
      setRequests(reqs);
      setDonors(dnrs);
      setUsers(usrs);
      setReports(reps);
    } catch (e) {
      setErr(e.message);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function setReqStatus(id, status) {
    try {
      await api(`/requests/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) });
      loadAll();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function deleteUser(id) {
    if (!window.confirm("Delete this user account?")) return;
    try {
      await api(`/users/${id}`, { method: "DELETE" });
      loadAll();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function updateReport(id, status) {
    try {
      await api(`/reports/${id}`, { method: "PATCH", body: JSON.stringify({ status }) });
      loadAll();
    } catch (e) {
      setErr(e.message);
    }
  }

  const donorMarkers = donors.map((d, idx) => {
    const [dLat, dLng] = resolveCoords(d, idx);
    return {
      lat: dLat,
      lng: dLng,
      color: d.available ? "#e53935" : "#6b7280",
      popup: `<b>Donor: ${d.name}</b> (${d.bloodGroup || "N/A"})<br>${d.city || "N/A"}`
    };
  });

  const requesterMarkers = requests.map((r, idx) => {
    const [rLat, rLng] = resolveCoords(r, idx);
    return {
      lat: rLat,
      lng: rLng,
      color: r.urgency === "Critical" ? "#ff1744" : "#e53935",
      popup: `<b>Request: ${r.bloodGroup} (${r.units}u)</b><br>${r.hospital}, ${r.city}<br>By: ${r.requesterName} | ${r.status}`
    };
  });

  const criticalCount = requests.filter((r) => r.urgency === "Critical" && r.status !== "Completed" && r.status !== "Cancelled").length;
  const openReports = reports.filter((r) => r.status === "Open").length;

  return (
    <div className="page-full">
      <div className="full-tabs">
        <button className={`tab-btn ${tab === "maps" ? "active" : ""}`} onClick={() => setTab("maps")}>
          Donors & Requesters Maps
        </button>
        <button className={`tab-btn ${tab === "requests" ? "active" : ""}`} onClick={() => setTab("requests")}>
          Requests Made ({requests.length})
        </button>
        <button className={`tab-btn ${tab === "users" ? "active" : ""}`} onClick={() => setTab("users")}>
          Users ({users.length})
        </button>
        <button className={`tab-btn ${tab === "reports" ? "active" : ""}`} onClick={() => setTab("reports")}>
          Reports ({openReports})
        </button>
      </div>

      <div className="tab-content">
        <div className="stats-strip">
          <div className="stat-tile">
            <span className="stat-label">Total Donors</span>
            <span className="stat-value">{donors.length}</span>
          </div>
          <div className="stat-tile">
            <span className="stat-label">Total Requests</span>
            <span className="stat-value">{requests.length}</span>
          </div>
          <div className="stat-tile">
            <span className="stat-label">Active Critical</span>
            <span className="stat-value red">{criticalCount}</span>
          </div>
          <div className="stat-tile">
            <span className="stat-label">Open Reports</span>
            <span className="stat-value red">{openReports}</span>
          </div>
        </div>

        {err && <div className="error">{err}</div>}

        {tab === "maps" && (
          <div className="maps-dual">
            <div className="panel">
              <div className="panel-header">
                <h3>All Donors Map</h3>
                <span className="muted">{donors.length} donors</span>
              </div>
              <MapView markers={donorMarkers} />
            </div>
            <div className="panel">
              <div className="panel-header">
                <h3>All Requesters / Requests Map</h3>
                <span className="muted">{requests.length} requests</span>
              </div>
              <MapView markers={requesterMarkers} />
            </div>
          </div>
        )}

        {tab === "requests" && (
          <div className="panel" style={{ flex: 1 }}>
            <h3>All Requests Made</h3>
            <div className="scroll-list">
              {requests.length === 0 ? (
                <p className="muted">No requests yet.</p>
              ) : (
                requests.map((r) => {
                  const closed = r.status === "Completed" || r.status === "Cancelled";
                  return (
                    <div key={r.id} className={`card ${r.urgency === "Critical" ? "crit" : ""}`}>
                      <div className="card-top">
                        <div>
                          <span className="bg-pill">{r.bloodGroup}</span>
                          <b>{r.units} Units</b> — {r.hospital}, {r.city}
                        </div>
                        <div>
                          <span className={`badge ${r.urgency === "Critical" ? "crit" : "norm"}`}>{r.urgency}</span>
                          <span className="badge status">{r.status}</span>
                        </div>
                      </div>
                      <div className="muted" style={{ marginTop: 6 }}>
                        By: {r.requesterName} &nbsp;|&nbsp; Date: {String(r.requiredDate).slice(0, 10)} &nbsp;|&nbsp; Responses: {r.responses.length}
                      </div>
                      {!closed && (
                        <div className="btn-row">
                          <button className="small" onClick={() => setReqStatus(r.id, "Completed")}>Fulfilled</button>
                          <button className="secondary small" onClick={() => setReqStatus(r.id, "Cancelled")}>Cancel</button>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {tab === "users" && (
          <div className="panel" style={{ flex: 1 }}>
            <h3>All Users</h3>
            <div className="scroll-list">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Blood Group</th>
                    <th>City</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td><b>{u.name}</b></td>
                      <td>{u.email}</td>
                      <td><span className="badge status">{u.role}</span></td>
                      <td>{u.bloodGroup ? <span className="bg-pill">{u.bloodGroup}</span> : "—"}</td>
                      <td>{u.city || "—"}</td>
                      <td>
                        {u.role !== "admin" ? (
                          <button className="secondary small" onClick={() => deleteUser(u.id)}>Delete</button>
                        ) : (
                          <span className="muted">Admin</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "reports" && (
          <div className="panel" style={{ flex: 1 }}>
            <h3>Reported Activity</h3>
            <div className="scroll-list">
              {reports.length === 0 ? (
                <p className="muted">No reports submitted.</p>
              ) : (
                reports.map((rep) => (
                  <div key={rep.id} className="card">
                    <div className="card-top">
                      <div>
                        <b>{rep.reporterName}</b>
                        {rep.requestId && ` — Request #${rep.requestId} (${rep.bloodGroup || ""} at ${rep.hospital || ""})`}
                      </div>
                      <span className="badge status">{rep.status}</span>
                    </div>
                    <div style={{ marginTop: 6 }}>Reason: {rep.reason}</div>
                    {rep.status === "Open" && (
                      <div className="btn-row">
                        <button className="small" onClick={() => updateReport(rep.id, "Resolved")}>Resolve</button>
                        <button className="secondary small" onClick={() => updateReport(rep.id, "Dismissed")}>Dismiss</button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
