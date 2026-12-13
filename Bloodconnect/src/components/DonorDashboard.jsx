import React, { useEffect, useState } from "react";
import { api } from "../api";
import MapView, { resolveCoords } from "./MapView";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export default function DonorDashboard({ user, onUserUpdate }) {
  const [tab, setTab] = useState("map");
  const [requests, setRequests] = useState([]);
  const [onlyMatching, setOnlyMatching] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  // Profile form
  const [bloodGroup, setBloodGroup] = useState(user.bloodGroup || "O+");
  const [city, setCity] = useState(user.city || "");
  const [contact, setContact] = useState(user.contact || "");
  const [available, setAvailable] = useState(Boolean(user.available));
  const [shareContact, setShareContact] = useState(Boolean(user.shareContact));
  const [lat, setLat] = useState(user.lat || null);
  const [lng, setLng] = useState(user.lng || null);

  async function loadRequests() {
    try {
      setRequests(await api("/requests"));
    } catch (e) {
      setErr(e.message);
    }
  }

  useEffect(() => {
    loadRequests();
  }, []);

  async function respond(id) {
    setMsg("");
    setErr("");
    try {
      await api(`/requests/${id}/respond`, {
        method: "POST",
        body: JSON.stringify({ message: "Willing to donate" })
      });
      setMsg("Response sent to requester.");
      loadRequests();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function reportRequest(id) {
    const reason = window.prompt("Reason for reporting:");
    if (!reason) return;
    try {
      await api("/reports", { method: "POST", body: JSON.stringify({ requestId: id, reason }) });
      setMsg("Report submitted.");
    } catch (e) {
      setErr(e.message);
    }
  }

  async function saveProfile(e) {
    e.preventDefault();
    setMsg("");
    setErr("");
    try {
      const updated = await api("/profile", {
        method: "PUT",
        body: JSON.stringify({ bloodGroup, city, contact, available, shareContact, lat, lng })
      });
      onUserUpdate(updated);
      setMsg("Profile saved.");
    } catch (e) {
      setErr(e.message);
    }
  }

  const activeRequests = requests.filter((r) => r.status !== "Completed" && r.status !== "Cancelled");
  const filteredRequests = activeRequests.filter((r) => !onlyMatching || !user.bloodGroup || r.bloodGroup === user.bloodGroup);
  const criticalCount = activeRequests.filter((r) => r.urgency === "Critical").length;
  const matchingCount = activeRequests.filter((r) => user.bloodGroup && r.bloodGroup === user.bloodGroup).length;

  const requesterMarkers = activeRequests.map((r, idx) => {
    const [rLat, rLng] = resolveCoords(r, idx);
    return {
      lat: rLat,
      lng: rLng,
      color: r.urgency === "Critical" ? "#ff1744" : "#e53935",
      popup: `<b>${r.bloodGroup} (${r.units}u) — ${r.urgency}</b><br>${r.hospital}, ${r.city}<br>By: ${r.requesterName} | ${r.status}`
    };
  });

  return (
    <div className="page-full">
      <div className="full-tabs">
        <button className={`tab-btn ${tab === "map" ? "active" : ""}`} onClick={() => setTab("map")}>
          Requesters Map ({activeRequests.length})
        </button>
        <button className={`tab-btn ${tab === "requests" ? "active" : ""}`} onClick={() => setTab("requests")}>
          Requests Made ({requests.length})
        </button>
        <button className={`tab-btn ${tab === "profile" ? "active" : ""}`} onClick={() => setTab("profile")}>
          My Profile
        </button>
      </div>

      <div className="tab-content">
        <div className="stats-strip">
          <div className="stat-tile">
            <span className="stat-label">Active Requests</span>
            <span className="stat-value">{activeRequests.length}</span>
          </div>
          <div className="stat-tile">
            <span className="stat-label">Critical Emergencies</span>
            <span className="stat-value red">{criticalCount}</span>
          </div>
          <div className="stat-tile">
            <span className="stat-label">Matching Your Type ({user.bloodGroup || "N/A"})</span>
            <span className="stat-value red">{matchingCount}</span>
          </div>
          <div className="stat-tile">
            <span className="stat-label">My Availability</span>
            <span className="stat-value" style={{ fontSize: 16 }}>{available ? "Available" : "Paused"}</span>
          </div>
        </div>

        {msg && <div className="success">{msg}</div>}
        {err && <div className="error">{err}</div>}

        {tab === "map" && (
          <div className="split-full">
            <div className="panel">
              <div className="panel-header">
                <h3>All Blood Requesters Across India</h3>
                <span className="muted">{activeRequests.length} active pins</span>
              </div>
              <MapView markers={requesterMarkers} />
            </div>

            <div className="panel">
              <div className="panel-header">
                <h3>Active Requests</h3>
                <label className="checkbox-row" style={{ margin: 0 }}>
                  <input type="checkbox" checked={onlyMatching} onChange={(e) => setOnlyMatching(e.target.checked)} />
                  Match my blood group ({user.bloodGroup || "N/A"})
                </label>
              </div>
              <div className="scroll-list">
                {filteredRequests.length === 0 ? (
                  <p className="muted">No active requests.</p>
                ) : (
                  filteredRequests.map((r) => {
                    const already = r.responses.some((res) => res.donorId === user.id);
                    const [rLat, rLng] = resolveCoords(r);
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
                          Requester: {r.requesterName} &nbsp;|&nbsp; Needed: {String(r.requiredDate).slice(0, 10)}
                        </div>
                        <div className="btn-row">
                          <button className="small" disabled={already} onClick={() => respond(r.id)}>
                            {already ? "Responded" : "I Can Donate"}
                          </button>
                          <a
                            href={`https://www.google.com/maps/dir/?api=1&destination=${rLat},${rLng}`}
                            target="_blank"
                            rel="noreferrer"
                            className="muted"
                          >
                            Directions
                          </a>
                          <button className="secondary small" onClick={() => reportRequest(r.id)}>Report</button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}

        {tab === "requests" && (
          <div className="panel" style={{ flex: 1 }}>
            <h3>All Requests Made</h3>
            <div className="scroll-list">
              {requests.length === 0 ? (
                <p className="muted">No requests made yet.</p>
              ) : (
                requests.map((r) => {
                  const already = r.responses.some((res) => res.donorId === user.id);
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
                        Requester: {r.requesterName} &nbsp;|&nbsp; Needed by: {String(r.requiredDate).slice(0, 10)}
                      </div>
                      {!closed && (
                        <div className="btn-row">
                          <button className="small" disabled={already} onClick={() => respond(r.id)}>
                            {already ? "Responded" : "I Can Donate"}
                          </button>
                          <button className="secondary small" onClick={() => reportRequest(r.id)}>Report</button>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {tab === "profile" && (
          <div className="panel" style={{ flex: 1 }}>
            <h3>My Donor Profile</h3>
            <form onSubmit={saveProfile} className="split-full">
              <div>
                <div className="form-group">
                  <label>Blood Group</label>
                  <select value={bloodGroup} onChange={(e) => setBloodGroup(e.target.value)}>
                    {BLOOD_GROUPS.map((bg) => <option key={bg} value={bg}>{bg}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>City / Area</label>
                  <input value={city} onChange={(e) => setCity(e.target.value)} required />
                </div>
                <div className="form-group">
                  <label>Contact Phone</label>
                  <input value={contact} onChange={(e) => setContact(e.target.value)} required />
                </div>
                <label className="checkbox-row">
                  <input type="checkbox" checked={available} onChange={(e) => setAvailable(e.target.checked)} />
                  Available to donate
                </label>
                <label className="checkbox-row">
                  <input type="checkbox" checked={shareContact} onChange={(e) => setShareContact(e.target.checked)} />
                  Share contact details with requesters
                </label>
                <button type="submit" style={{ marginTop: 8 }}>Save Profile</button>
              </div>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, marginBottom: 6 }}>
                  Pin Your City / Area on Map (Optional)
                </label>
                <MapView lat={lat} lng={lng} label={city || "My Area"} onPick={(la, ln) => { setLat(la); setLng(ln); }} />
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
