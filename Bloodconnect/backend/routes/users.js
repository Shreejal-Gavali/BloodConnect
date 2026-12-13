const express = require("express");
const { pool } = require("../db");
const { authRequired, requireRole } = require("../middleware/auth");

const router = express.Router();

// Search donors (respects shareContact privacy on server)
router.get("/donors", authRequired, async (req, res) => {
  try {
    const { bloodGroup, city, available } = req.query;
    let sql = `
      SELECT id, name, bloodGroup, city, available, shareContact, lat, lng,
             CASE WHEN shareContact = 1 THEN contact ELSE 'Hidden' END AS contact
      FROM users
      WHERE role = 'donor'
    `;
    const params = [];

    if (available === "only") {
      sql += " AND available = 1";
    }
    if (bloodGroup) {
      sql += " AND UPPER(bloodGroup) LIKE ?";
      params.push(`%${bloodGroup.trim().toUpperCase()}%`);
    }
    if (city) {
      sql += " AND LOWER(city) LIKE ?";
      params.push(`%${city.trim().toLowerCase()}%`);
    }

    sql += " ORDER BY available DESC, name ASC";
    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch {
    res.status(500).json({ error: "Failed to load donors" });
  }
});

// Update own profile (both donor and requester)
router.put("/profile", authRequired, async (req, res) => {
  try {
    const { name, bloodGroup, city, contact, available, shareContact, lat, lng } = req.body;
    await pool.query(
      `UPDATE users
       SET name = COALESCE(?, name),
           bloodGroup = ?,
           city = ?,
           contact = ?,
           available = ?,
           shareContact = ?,
           lat = ?,
           lng = ?
       WHERE id = ?`,
      [
        name ? name.trim() : null,
        bloodGroup || null,
        city || "",
        contact || "",
        available ? 1 : 0,
        shareContact ? 1 : 0,
        lat !== undefined && lat !== null && lat !== "" ? Number(lat) : null,
        lng !== undefined && lng !== null && lng !== "" ? Number(lng) : null,
        req.user.id
      ]
    );
    const [rows] = await pool.query(
      "SELECT id, name, email, role, bloodGroup, city, contact, available, shareContact, lat, lng FROM users WHERE id = ?",
      [req.user.id]
    );
    res.json(rows[0]);
  } catch {
    res.status(500).json({ error: "Failed to update profile" });
  }
});

// Admin: list all users (no passwords)
router.get("/users", authRequired, requireRole("admin"), async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT id, name, email, role, bloodGroup, city, contact, available, lat, lng, createdAt FROM users ORDER BY id DESC"
    );
    res.json(rows);
  } catch {
    res.status(500).json({ error: "Failed to load users" });
  }
});

// Admin: delete user
router.delete("/users/:id", authRequired, requireRole("admin"), async (req, res) => {
  try {
    if (Number(req.params.id) === req.user.id) {
      return res.status(400).json({ error: "Cannot delete your own admin account" });
    }
    await pool.query("DELETE FROM users WHERE id = ?", [req.params.id]);
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: "Failed to delete user" });
  }
});

module.exports = router;
