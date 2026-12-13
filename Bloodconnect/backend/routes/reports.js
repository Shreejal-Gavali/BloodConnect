const express = require("express");
const { pool } = require("../db");
const { authRequired, requireRole } = require("../middleware/auth");

const router = express.Router();

// Any logged-in user can report a request/activity
router.post("/", authRequired, async (req, res) => {
  try {
    const { requestId, reason } = req.body;
    if (!reason || !reason.trim()) {
      return res.status(400).json({ error: "Please provide a reason for reporting" });
    }
    await pool.query(
      "INSERT INTO reports (reporterId, requestId, reason) VALUES (?, ?, ?)",
      [req.user.id, requestId || null, reason.trim()]
    );
    res.status(201).json({ ok: true });
  } catch {
    res.status(500).json({ error: "Failed to submit report" });
  }
});

// Admin: view all reports
router.get("/", authRequired, requireRole("admin"), async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT rep.*, u.name AS reporterName, req.bloodGroup, req.hospital
       FROM reports rep
       JOIN users u ON rep.reporterId = u.id
       LEFT JOIN requests req ON rep.requestId = req.id
       ORDER BY FIELD(rep.status, 'Open', 'Resolved', 'Dismissed'), rep.id DESC`
    );
    res.json(rows);
  } catch {
    res.status(500).json({ error: "Failed to load reports" });
  }
});

// Admin: update report status
router.patch("/:id", authRequired, requireRole("admin"), async (req, res) => {
  try {
    const { status } = req.body;
    if (!["Open", "Resolved", "Dismissed"].includes(status)) {
      return res.status(400).json({ error: "Invalid report status" });
    }
    await pool.query("UPDATE reports SET status = ? WHERE id = ?", [status, req.params.id]);
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: "Failed to update report" });
  }
});

module.exports = router;
