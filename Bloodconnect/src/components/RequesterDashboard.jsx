import React, { useEffect, useState } from "react";
import { api } from "../api";
import MapView, { resolveCoords } from "./MapView";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

export default function RequesterDashboard({ user, onUserUpdate }) {
  const [tab, setTab] = useState("map");
  const [reqFilter, setReqFilter] = useState("all");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  // Create request form
  const [bloodGroup, setBloodGroup] = useState("O+");
  const [units, setUnits] = useState(1);
  const [hospital, setHospital] = useState("");
  const [city, setCity] = useState(user.city || "");
  const [requiredDate, setRequiredDate] = useState(new Date().toISOString().slice(0, 10));
  const [emergency, setEmergency] = useState(false);
  const [lat, setLat] = useState(null);
  const [lng, setLng] = useState(null);

  // Data
  const [requests, setRequests] = useState([]);
  const [donors, setDonors] = useState([]);
  const [fBlood, setFBlood] = useState("");
  const [fCity, setFCity] = useState("");
  const [fAvail, setFAvail] = useState("all");

  // Profile
  const [pCity, setPCity] = useState(user.city || "");
  const [pContact, setPContact] = useState(user.contact || "");
  const [pShare, setPShare] = useState(Boolean(user.shareContact));

  async function loadRequests() {
    try {
      setRequests(await api("/requests"));
    } catch (e) {
      setErr(e.message);
    }
  }

  async function loadDonors() {
    try {
      const q = new URLSearchParams({ bloodGroup: fBlood, city: fCity, available: fAvail });
      setDonors(await api(`/donors?${q}`));
    } catch (e) {
      setErr(e.message);
    }
  }

  useEffect(() => {
    loadRequests();
  }, []);

  useEffect(() => {
    loadDonors();
  }, [fBlood, fCity, fAvail]);

  async function handleCreateRequest(e) {
    e.preventDefault();
    setMsg("");
    setErr("");
    try {
      const res = await api("/requests", {
        method: "POST",
        body: JSON.stringify({ bloodGroup, units, hospital, city, requiredDate, emergency, lat, lng })
      });
      setMsg(`Request submitted (${res.urgency})`);
      setHospital("");
      setEmergency(false);
      setLat(null);
      setLng(null);
      loadRequests();
    } catch (e) {
      setErr(e.message);
    }
  }

  async function changeStatus(id, status) {
    setMsg("");
    setErr("");
    try {
      await api(`/requests/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) });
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
        body: JSON.stringify({ city: pCity, contact: pContact, available: true, shareContact: pShare })
      });
      onUserUpdate(updated);
      setMsg("Profile saved.");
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
      popup: `<b>${d.name}</b> (${d.bloodGroup || "N/A"})<br>${d.city || "Unknown"}<br>${d.available ? "Available" : "Unavailable"}<br>Contact: ${d.contact}`
    };
  });

  const visibleRequests = reqFilter === "mine" ? requests.filter((r) => r.requesterId === user.id) : requests;
  const activeCount = requests.filter((r) => r.status !== "Completed" && r.status !== "Cancelled").length;
  const criticalCount = requests.filter((r) => r.urgency === "Critical" && r.status !== "Completed" && r.status !== "Cancelled").length;
  const availableDonors = donors.filter((d) => d.available).length;

  return (
    <div className="page-full">
      <div className="full-tabs">
        <button className={`tab-btn ${tab === "map" ? "active" : ""}`} onClick={() => setTab("map")}>
          All Donors & Map ({donors.length})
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
            <span className="stat-label">Registered Donors</span>
            <span className="stat-value">{donors.length}</span>
          </div>
          <div className="stat-tile">
            <span className="stat-label">Available Donors</span>
            <span className="stat-value red">{availableDonors}</span>
          </div>
          <div className="stat-tile">
            <span className="stat-label">Active Requests</span>
            <span className="stat-value">{activeCount}</span>
          </div>
          <div className="stat-tile">
            <span className="stat-label">Critical Requests</span>
            <span className="stat-value red">{criticalCount}</span>
          </div>
        </div>

        {msg && <div className="success">{msg}</div>}
        {err && <div className="error">{err}</div>}

        {tab === "map" && (
          <div className="split-full">
            <div className="panel">
              <div className="panel-header">
                <h3>All Donors Across India</h3>
                <span className="muted">{donors.length} pins</span>
              </div>
              <MapView markers={donorMarkers} />
            </div>

            <div className="panel">
              <div className="panel-header">
                <h3>Search & Filter Donors</h3>
                <span className="muted">{donors.length} shown</span>
              </div>
              <div className="chips">
                <button type="button" className={`chip ${fBlood === "" ? "active" : ""}`} onClick={() => setFBlood("")}>All</button>
                {BLOOD_GROUPS.map((bg) => (
                  <button key={bg} type="button" className={`chip ${fBlood === bg ? "active" : ""}`} onClick={() => setFBlood(bg)}>
                    {bg}
                  </button>
                ))}
              </div>
              <div className="grid-2" style={{ marginBottom: 10 }}>
                <input value={fCity} onChange={(e) => setFCity(e.target.value)} placeholder="Search by city (e.g. Pune, Delhi)..." />
                <label className="checkbox-row" style={{ margin: 0 }}>
                  <input type="checkbox" checked={fAvail === "only"} onChange={(e) => setFAvail(e.target.checked ? "only" : "all")} />
                  Available donors only
                </label>
              </div>
              <div className="scroll-list">
                {donors.length === 0 ? (
                  <p className="muted">No donors found.</p>
                ) : (
                  donors.map((d) => (
                    <div key={d.id} className="card">
                      <div className="card-top">
                        <div>
                          <span className="bg-pill">{d.bloodGroup || "N/A"}</span>
                          <b>{d.name}</b>
                        </div>
                        <span className={`badge ${d.available ? "ok" : "norm"}`}>{d.available ? "Available" : "Unavailable"}</span>
                      </div>
                      <div className="muted" style={{ marginTop: 6 }}>
                        City: {d.city || "N/A"} &nbsp;|&nbsp; Contact: {d.contact}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {tab === "requests" && (
          <div className="split-full">
            <div className="panel">
              <h3>Create Blood Request</h3>
              <form onSubmit={handleCreateRequest}>
                <div className="grid-2">
                  <div className="form-group">
                    <label>Blood Group</label>
                    <select value={bloodGroup} onChange={(e) => setBloodGroup(e.target.value)}>
                      {BLOOD_GROUPS.map((bg) => <option key={bg} value={bg}>{bg}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Units</label>
                    <input type="number" min="1" value={units} onChange={(e) => setUnits(e.target.value)} required />
                  </div>
                </div>
                <div className="form-group">
                  <label>Hospital</label>
                  <input value={hospital} onChange={(e) => setHospital(e.target.value)} placeholder="e.g. AIIMS Delhi" required />
                </div>
                <div className="grid-2">
                  <div className="form-group">
                    <label>City</label>
                    <input value={city} onChange={(e) => setCity(e.target.value)} required />
                  </div>
                  <div className="form-group">
                    <label>Required Date</label>
                    <input type="date" value={requiredDate} onChange={(e) => setRequiredDate(e.target.value)} required />
                  </div>
                </div>
                <label className="checkbox-row">
                  <input type="checkbox" checked={emergency} onChange={(e) => setEmergency(e.target.checked)} />
                  Emergency (Critical Priority)
                </label>
                <div className="form-group">
                  <label>Pin Hospital on Map (Click map or search)</label>
                  <MapView lat={lat} lng={lng} label={hospital || "Hospital"} onPick={(la, ln) => { setLat(la); setLng(ln); }} height={210} />
                </div>
                <button type="submit" style={{ width: "100%" }}>Submit Request</button>
              </form>
            </div>

            <div className="panel">
              <div className="panel-header">
                <h3>Requests Made</h3>
                <div className="btn-row" style={{ marginTop: 0 }}>
                  <button className={`small ${reqFilter === "all" ? "" : "outline"}`} onClick={() => setReqFilter("all")}>All ({requests.length})</button>
                  <button className={`small ${reqFilter === "mine" ? "" : "outline"}`} onClick={() => setReqFilter("mine")}>My Requests</button>
                </div>
              </div>
              <div className="scroll-list">
                {visibleRequests.length === 0 ? (
                  <p className="muted">No requests found.</p>
                ) : (
                  visibleRequests.map((r) => {
                    const isMine = r.requesterId === user.id;
                    const isClosed = r.status === "Completed" || r.status === "Cancelled";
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
                          By: {r.requesterName} &nbsp;|&nbsp; Needed: {String(r.requiredDate).slice(0, 10)}
                        </div>
                        <div style={{ marginTop: 6, fontSize: 12.5 }}>
                          <b>Responses ({r.responses.length}):</b>{" "}
                          {r.responses.length === 0
                            ? "None yet"
                            : r.responses.map((res) => `${res.donorName} (${res.contact})`).join(", ")}
                        </div>
                        <div className="btn-row">
                          {isMine && !isClosed && (
                            <>
                              {r.status !== "Accepted" && <button className="small" onClick={() => changeStatus(r.id, "Accepted")}>Accept</button>}
                              <button className="small" onClick={() => changeStatus(r.id, "Completed")}>Fulfilled</button>
                              <button className="secondary small" onClick={() => changeStatus(r.id, "Cancelled")}>Cancel</button>
                            </>
                          )}
                          {!isMine && (
                            <button className="outline small" onClick={() => reportRequest(r.id)}>Report</button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}

        {tab === "profile" && (
          <div className="panel" style={{ flex: 1 }}>
            <h3>My Profile</h3>
            <form onSubmit={saveProfile} style={{ maxWidth: 520 }}>
              <div className="form-group">
                <label>City / Area</label>
                <input value={pCity} onChange={(e) => setPCity(e.target.value)} required />
              </div>
              <div className="form-group">
                <label>Contact Phone</label>
                <input value={pContact} onChange={(e) => setPContact(e.target.value)} required />
              </div>
              <label className="checkbox-row">
                <input type="checkbox" checked={pShare} onChange={(e) => setPShare(e.target.checked)} />
                Share my contact details with donors
              </label>
              <button type="submit">Save Profile</button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
