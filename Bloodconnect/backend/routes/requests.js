const express = require("express");
const { pool } = require("../db");
const { authRequired, requireRole } = require("../middleware/auth");

const router = express.Router();

const ALLOWED_TRANSITIONS = {
  Pending: ["Donor Found", "Accepted", "Completed", "Cancelled"],
  "Donor Found": ["Accepted", "Completed", "Cancelled"],
  Accepted: ["Completed", "Cancelled"],
  Completed: [],
  Cancelled: []
};

function classifyUrgency(emergency, units, requiredDate) {
  if (emergency || Number(units) >= 3) return "Critical";
  if (requiredDate) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(requiredDate);
    const diffDays = (target - today) / (1000 * 60 * 60 * 24);
    if (diffDays <= 1) return "Critical";
  }
  return "Normal";
}

// Get requests (Critical first, newest first) along with donor responses
router.get("/", authRequired, async (req, res) => {
  try {
    const [requests] = await pool.query(
      `SELECT r.*, u.name AS requesterName
       FROM requests r
       JOIN users u ON r.requesterId = u.id
       ORDER BY FIELD(r.urgency, 'Critical', 'Normal'), r.id DESC`
    );

    const [responses] = await pool.query(
      `SELECT resp.id, resp.requestId, resp.donorId, resp.message, resp.createdAt,
              u.name AS donorName,
              CASE WHEN u.shareContact = 1 THEN u.contact ELSE 'Hidden' END AS contact
       FROM responses resp
       JOIN users u ON resp.donorId = u.id
       ORDER BY resp.createdAt ASC`
    );

    const byReq = {};
    for (const resp of responses) {
      if (!byReq[resp.requestId]) byReq[resp.requestId] = [];
      byReq[resp.requestId].push(resp);
    }

    const result = requests.map((r) => ({ ...r, responses: byReq[r.id] || [] }));
    res.json(result);
  } catch {
    res.status(500).json({ error: "Failed to load requests" });
  }
});

// Create blood request
router.post("/", authRequired, requireRole("requester", "admin"), async (req, res) => {
  try {
    const { bloodGroup, units, hospital, city, requiredDate, emergency, lat, lng } = req.body;
    if (!bloodGroup || !hospital || !city || !requiredDate) {
      return res.status(400).json({ error: "Blood group, hospital, city, and required date are required" });
    }

    const safeUnits = Math.max(1, Number(units) || 1);
    const urgency = classifyUrgency(Boolean(emergency), safeUnits, requiredDate);

    const [result] = await pool.query(
      `INSERT INTO requests (requesterId, bloodGroup, units, hospital, city, requiredDate, emergency, urgency, lat, lng)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        bloodGroup.trim().toUpperCase(),
        safeUnits,
        hospital.trim(),
        city.trim(),
        requiredDate,
        emergency ? 1 : 0,
        urgency,
        lat !== undefined && lat !== "" ? Number(lat) : null,
        lng !== undefined && lng !== "" ? Number(lng) : null
      ]
    );

    res.status(201).json({ id: result.insertId, urgency });
  } catch {
    res.status(500).json({ error: "Failed to create request" });
  }
});

// Donor responds to a request
router.post("/:id/respond", authRequired, requireRole("donor"), async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM requests WHERE id = ?", [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: "Request not found" });

    const request = rows[0];
    if (request.status === "Completed" || request.status === "Cancelled") {
      return res.status(400).json({ error: "Request is already closed" });
    }

    await pool.query(
      "INSERT INTO responses (requestId, donorId, message) VALUES (?, ?, ?)",
      [req.params.id, req.user.id, req.body.message || "Willing to donate"]
    );

    if (request.status === "Pending") {
      await pool.query("UPDATE requests SET status = 'Donor Found' WHERE id = ?", [req.params.id]);
    }

    res.json({ ok: true });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(400).json({ error: "You have already responded to this request" });
    }
    res.status(500).json({ error: "Failed to send response" });
  }
});

// Update request status (owner requester or admin, with transition validation)
router.patch("/:id/status", authRequired, requireRole("requester", "admin"), async (req, res) => {
  try {
    const { status } = req.body;
    const [rows] = await pool.query("SELECT * FROM requests WHERE id = ?", [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: "Request not found" });

    const request = rows[0];
    if (req.user.role !== "admin" && request.requesterId !== req.user.id) {
      return res.status(403).json({ error: "You can only update your own requests" });
    }

    const allowed = ALLOWED_TRANSITIONS[request.status] || [];
    if (!allowed.includes(status)) {
      return res.status(400).json({ error: `Cannot change status from ${request.status} to ${status}` });
    }

    await pool.query("UPDATE requests SET status = ? WHERE id = ?", [status, req.params.id]);
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: "Failed to update status" });
  }
});

module.exports = router;
