const path = require("path");
const fs = require("fs");
const express = require("express");
const cors = require("cors");
const { initDatabase } = require("./backend/db");

const authRoutes = require("./backend/routes/auth");
const userRoutes = require("./backend/routes/users");
const requestRoutes = require("./backend/routes/requests");
const reportRoutes = require("./backend/routes/reports");

const app = express();
app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api", userRoutes);
app.use("/api/requests", requestRoutes);
app.use("/api/reports", reportRoutes);

// Serve React build in production if dist/ exists
const distPath = path.join(__dirname, "dist");
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get("*", (req, res) => res.sendFile(path.join(distPath, "index.html")));
}

const PORT = process.env.PORT || 3000;
app.listen(PORT, async () => {
  console.log(`BloodConnect server running on http://localhost:${PORT}`);
  try {
    await initDatabase();
    console.log("MySQL database ready.");
  } catch (err) {
    console.warn("MySQL not connected yet:", err.code || err.message);
  }
});
