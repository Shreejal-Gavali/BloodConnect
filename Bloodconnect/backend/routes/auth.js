const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { pool, initDatabase } = require("../db");
const { JWT_SECRET, authRequired } = require("../middleware/auth");

const router = express.Router();

const SAFE_USER_FIELDS = "id, name, email, role, bloodGroup, city, contact, available, shareContact, lat, lng";

function formatDbError(err, fallback) {
  console.error("Auth DB error:", err.code || err.name, err.message);
  if (err.code === "ER_ACCESS_DENIED_ERROR") {
    return "MySQL access denied. Check DB_USER / DB_PASSWORD in backend/db.js.";
  }
  if (err.code === "ECONNREFUSED" || err.name === "AggregateError") {
    return "MySQL is not running. Start MySQL (XAMPP/WAMP) on port 3306 first.";
  }
  return err.sqlMessage || fallback;
}

router.post("/register", async (req, res) => {
  try {
    await initDatabase();
    const { name, email, password, role, bloodGroup, city, contact, lat, lng } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: "Name, email, and password are required" });
    }
    const safeRole = role === "donor" ? "donor" : "requester";
    const hash = await bcrypt.hash(password, 10);

    const [result] = await pool.query(
      `INSERT INTO users (name, email, password, role, bloodGroup, city, contact, lat, lng)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        name.trim(),
        email.trim().toLowerCase(),
        hash,
        safeRole,
        bloodGroup || null,
        city || "",
        contact || "",
        lat !== undefined && lat !== null && lat !== "" ? Number(lat) : null,
        lng !== undefined && lng !== null && lng !== "" ? Number(lng) : null
      ]
    );

    const user = {
      id: result.insertId,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      role: safeRole,
      bloodGroup: bloodGroup || null,
      city: city || "",
      contact: contact || "",
      available: 1,
      shareContact: 1,
      lat: lat ? Number(lat) : null,
      lng: lng ? Number(lng) : null
    };

    const token = jwt.sign({ id: user.id, role: user.role, name: user.name }, JWT_SECRET, { expiresIn: "7d" });
    res.status(201).json({ token, user });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(400).json({ error: "Email already registered" });
    }
    res.status(500).json({ error: formatDbError(err, "Registration failed") });
  }
});

router.post("/login", async (req, res) => {
  try {
    await initDatabase();
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: "Email and password required" });

    const [rows] = await pool.query("SELECT * FROM users WHERE email = ?", [email.trim().toLowerCase()]);
    if (rows.length === 0) return res.status(401).json({ error: "Invalid email or password" });

    const userRow = rows[0];
    const ok = await bcrypt.compare(password, userRow.password);
    if (!ok) return res.status(401).json({ error: "Invalid email or password" });

    const { password: _, ...user } = userRow;
    const token = jwt.sign({ id: user.id, role: user.role, name: user.name }, JWT_SECRET, { expiresIn: "7d" });
    res.json({ token, user });
  } catch (err) {
    res.status(500).json({ error: formatDbError(err, "Login failed") });
  }
});

router.get("/me", authRequired, async (req, res) => {
  try {
    await initDatabase();
    const [rows] = await pool.query(`SELECT ${SAFE_USER_FIELDS} FROM users WHERE id = ?`, [req.user.id]);
    if (rows.length === 0) return res.status(404).json({ error: "User not found" });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: formatDbError(err, "Could not load user") });
  }
});

module.exports = router;
