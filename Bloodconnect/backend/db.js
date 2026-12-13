const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");

const DB_CONFIG = {
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || ""
};
const DB_NAME = process.env.DB_NAME || "bloodconnect";

const pool = mysql.createPool({
  ...DB_CONFIG,
  database: DB_NAME,
  waitForConnections: true,
  connectionLimit: 10
});

let initialized = false;

async function initDatabase() {
  if (initialized) return;

  const conn = await mysql.createConnection(DB_CONFIG);
  try {
    await conn.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\``);
  } finally {
    await conn.end();
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(150) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      role ENUM('requester', 'donor', 'admin') NOT NULL DEFAULT 'requester',
      bloodGroup VARCHAR(10) DEFAULT NULL,
      city VARCHAR(100) DEFAULT NULL,
      contact VARCHAR(50) DEFAULT NULL,
      available TINYINT(1) NOT NULL DEFAULT 1,
      shareContact TINYINT(1) NOT NULL DEFAULT 1,
      lat DECIMAL(10, 7) DEFAULT NULL,
      lng DECIMAL(10, 7) DEFAULT NULL,
      createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS requests (
      id INT AUTO_INCREMENT PRIMARY KEY,
      requesterId INT NOT NULL,
      bloodGroup VARCHAR(10) NOT NULL,
      units INT NOT NULL DEFAULT 1,
      hospital VARCHAR(150) NOT NULL,
      city VARCHAR(100) NOT NULL,
      requiredDate DATE NOT NULL,
      emergency TINYINT(1) NOT NULL DEFAULT 0,
      urgency ENUM('Normal', 'Critical') NOT NULL DEFAULT 'Normal',
      status ENUM('Pending', 'Donor Found', 'Accepted', 'Completed', 'Cancelled') NOT NULL DEFAULT 'Pending',
      lat DECIMAL(10, 7) DEFAULT NULL,
      lng DECIMAL(10, 7) DEFAULT NULL,
      createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (requesterId) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS responses (
      id INT AUTO_INCREMENT PRIMARY KEY,
      requestId INT NOT NULL,
      donorId INT NOT NULL,
      message VARCHAR(255) DEFAULT NULL,
      createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY unique_donor_request (requestId, donorId),
      FOREIGN KEY (requestId) REFERENCES requests(id) ON DELETE CASCADE,
      FOREIGN KEY (donorId) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS reports (
      id INT AUTO_INCREMENT PRIMARY KEY,
      reporterId INT NOT NULL,
      requestId INT DEFAULT NULL,
      reason VARCHAR(255) NOT NULL,
      status ENUM('Open', 'Resolved', 'Dismissed') NOT NULL DEFAULT 'Open',
      createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (reporterId) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (requestId) REFERENCES requests(id) ON DELETE SET NULL
    )
  `);

  // Add lat/lng to users if an older schema.sql was imported earlier
  const [cols] = await pool.query("SHOW COLUMNS FROM users LIKE 'lat'");
  if (cols.length === 0) {
    await pool.query("ALTER TABLE users ADD COLUMN lat DECIMAL(10, 7) DEFAULT NULL, ADD COLUMN lng DECIMAL(10, 7) DEFAULT NULL");
  }

  const [rows] = await pool.query("SELECT COUNT(*) AS count FROM users");
  if (rows[0].count === 0) {
    const hash = await bcrypt.hash("1234", 10);
    await pool.query(
      `INSERT INTO users (name, email, password, role, bloodGroup, city, contact, available, shareContact, lat, lng)
       VALUES
       ('Aarav Sharma', 'req@test.com', ?, 'requester', 'O+', 'Pune', '9876543210', 1, 1, 18.5335, 73.8775),
       ('Priya Nair', 'donor@test.com', ?, 'donor', 'O+', 'Pune', '9876501234', 1, 1, 18.5204, 73.8567),
       ('Admin User', 'admin@test.com', ?, 'admin', NULL, 'Pune', '9000000000', 0, 0, NULL, NULL)`,
      [hash, hash, hash]
    );
    console.log("Seeded demo users (password: 1234): req@test.com, donor@test.com, admin@test.com");
  }

  initialized = true;
}

module.exports = { pool, initDatabase };
