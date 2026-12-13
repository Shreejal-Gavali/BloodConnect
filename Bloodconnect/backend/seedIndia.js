const bcrypt = require("bcryptjs");
const { pool, initDatabase } = require("./db");

const CITIES = [
  { city: "Mumbai", lat: 19.076, lng: 72.8777, hospitals: ["KEM Hospital", "Lilavati Hospital", "Kokilaben Hospital"] },
  { city: "Delhi", lat: 28.6139, lng: 77.209, hospitals: ["AIIMS Delhi", "Safdarjung Hospital", "Max Super Speciality"] },
  { city: "Bengaluru", lat: 12.9716, lng: 77.5946, hospitals: ["Manipal Hospital", "Apollo Hospital", "St. John's Medical"] },
  { city: "Hyderabad", lat: 17.385, lng: 78.4867, hospitals: ["NIMS Hospital", "Yashoda Hospital", "KIMS Hospital"] },
  { city: "Chennai", lat: 13.0827, lng: 80.2707, hospitals: ["Apollo Greams Road", "Rajiv Gandhi Govt Hospital", "MIOT International"] },
  { city: "Kolkata", lat: 22.5726, lng: 88.3639, hospitals: ["SSKM Hospital", "AMRI Hospital", "Fortis Kolkata"] },
  { city: "Pune", lat: 18.5204, lng: 73.8567, hospitals: ["Ruby Hall Clinic", "Sahyadri Hospital", "Sassoon General"] },
  { city: "Ahmedabad", lat: 23.0225, lng: 72.5714, hospitals: ["Civil Hospital", "Sterling Hospital", "Zydus Hospital"] },
  { city: "Jaipur", lat: 26.9124, lng: 75.7873, hospitals: ["SMS Hospital", "Fortis Escorts Jaipur", "Narayana Multispeciality"] },
  { city: "Lucknow", lat: 26.8467, lng: 80.9462, hospitals: ["SGPGI Lucknow", "KGMU Hospital", "Medanta Lucknow"] },
  { city: "Chandigarh", lat: 30.7333, lng: 76.7794, hospitals: ["PGIMER Chandigarh", "GMCH Sector 32", "Fortis Mohali"] },
  { city: "Bhopal", lat: 23.2599, lng: 77.4126, hospitals: ["AIIMS Bhopal", "Hamidia Hospital", "Bansal Hospital"] },
  { city: "Kochi", lat: 9.9312, lng: 76.2673, hospitals: ["Amrita Hospital", "Aster Medcity", "Lakeshore Hospital"] },
  { city: "Nagpur", lat: 21.1458, lng: 79.0882, hospitals: ["AIIMS Nagpur", "GMC Nagpur", "Care Hospital"] },
  { city: "Surat", lat: 21.1702, lng: 72.8311, hospitals: ["New Civil Hospital", "Kiran Hospital", "Sunshine Global"] },
  { city: "Patna", lat: 25.5941, lng: 85.1376, hospitals: ["AIIMS Patna", "PMCH Patna", "Paras HMRI"] },
  { city: "Indore", lat: 22.7196, lng: 75.8577, hospitals: ["MY Hospital", "CHL Hospital", "Bombay Hospital Indore"] },
  { city: "Visakhapatnam", lat: 17.6868, lng: 83.2185, hospitals: ["King George Hospital", "Apollo Vizag", "SevenHills Hospital"] },
  { city: "Guwahati", lat: 26.1445, lng: 91.7362, hospitals: ["GMCH Guwahati", "Nemcare Hospital", "Apollo Guwahati"] },
  { city: "Bhubaneswar", lat: 20.2961, lng: 85.8245, hospitals: ["AIIMS Bhubaneswar", "KIMS Bhubaneswar", "Apollo Bhubaneswar"] },
  { city: "Thiruvananthapuram", lat: 8.5241, lng: 76.9366, hospitals: ["SCTIMST", "KIMS Health", "Medical College Trivandrum"] },
  { city: "Vadodara", lat: 22.3072, lng: 73.1812, hospitals: ["SSG Hospital", "Sterling Vadodara", "Bhailal Amin Hospital"] },
  { city: "Coimbatore", lat: 11.0168, lng: 76.9558, hospitals: ["KMCH", "PSG Hospitals", "Ganga Hospital"] },
  { city: "Nashik", lat: 19.9975, lng: 73.7898, hospitals: ["Wockhardt Nashik", "Sahyadri Nashik", "Civil Hospital Nashik"] },
  { city: "Ranchi", lat: 23.3441, lng: 85.3096, hospitals: ["RIMS Ranchi", "Medica Ranchi", "Orchid Medical"] }
];

const BLOOD_GROUPS = ["O+", "A+", "B+", "AB+", "O-", "A-", "B-", "AB-"];

const DONOR_NAMES = [
  "Rohan Kulkarni", "Ananya Iyer", "Vikram Singh", "Sneha Patel", "Karthik Reddy",
  "Meera Krishnan", "Arjun Deshmukh", "Pooja Gupta", "Siddharth Joshi", "Divya Menon",
  "Nikhil Verma", "Kavya Rao", "Aditya Chatterjee", "Neha Bansal", "Pranav Patil",
  "Riya Mukherjee", "Harshvardhan Rana", "Shruti Nambiar", "Manish Tiwari", "Tanvi Shah",
  "Gaurav Malhotra", "Ishita Roy", "Saurabh Mishra", "Aishwarya Hegde", "Deepak Choudhary",
  "Nandini Kapoor", "Kunal Sinha", "Swati Deshpande", "Abhishek Das", "Pallavi Nair"
];

const REQUESTER_NAMES = [
  "Rajesh Khanna", "Sunita Agarwal", "Mohit Jain", "Rekha Pillai", "Alok Saxena",
  "Varun Bhatia", "Geeta Subramanian", "Sandeep Mehta", "Bhavna Chauhan", "Tarun Sengupta"
];

function jitter(val, idx) {
  const offset = (((idx * 37) % 19) - 9) * 0.004;
  return Number((val + offset).toFixed(6));
}

function dateOffset(days) {
  return new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
}

async function seedIndia() {
  await initDatabase();
  const hash = await bcrypt.hash("1234", 10);

  // 1. Insert 30 Donors across India
  const donorIds = [];
  for (let i = 0; i < 30; i++) {
    const loc = CITIES[i % CITIES.length];
    const name = DONOR_NAMES[i];
    const email = `donor${i + 1}@bloodconnect.in`;
    const bg = BLOOD_GROUPS[i % BLOOD_GROUPS.length];
    const contact = `98${String(10000000 + i * 317911).slice(0, 8)}`;
    const available = i % 5 === 0 ? 0 : 1; // 24 available, 6 paused
    const shareContact = i % 4 === 0 ? 0 : 1;

    await pool.query(
      `INSERT IGNORE INTO users (name, email, password, role, bloodGroup, city, contact, available, shareContact, lat, lng)
       VALUES (?, ?, ?, 'donor', ?, ?, ?, ?, ?, ?, ?)`,
      [name, email, hash, bg, loc.city, contact, available, shareContact, jitter(loc.lat, i), jitter(loc.lng, i + 3)]
    );
  }

  const [donorRows] = await pool.query("SELECT id FROM users WHERE role = 'donor'");
  donorRows.forEach((r) => donorIds.push(r.id));

  // 2. Insert 10 Requesters across India
  for (let i = 0; i < 10; i++) {
    const loc = CITIES[(i * 2) % CITIES.length];
    const name = REQUESTER_NAMES[i];
    const email = `requester${i + 1}@bloodconnect.in`;
    const bg = BLOOD_GROUPS[(i + 2) % BLOOD_GROUPS.length];
    const contact = `97${String(20000000 + i * 412345).slice(0, 8)}`;

    await pool.query(
      `INSERT IGNORE INTO users (name, email, password, role, bloodGroup, city, contact, available, shareContact, lat, lng)
       VALUES (?, ?, ?, 'requester', ?, ?, ?, 1, 1, ?, ?)`,
      [name, email, hash, bg, loc.city, contact, jitter(loc.lat, i + 5), jitter(loc.lng, i + 7)]
    );
  }

  const [reqUsers] = await pool.query("SELECT id FROM users WHERE role = 'requester'");
  const requesterIds = reqUsers.map((r) => r.id);

  // 3. Insert 50 Blood Requests across India (only if fewer than 50 exist)
  const [countRows] = await pool.query("SELECT COUNT(*) AS count FROM requests");
  const existing = countRows[0].count;
  const toInsert = Math.max(0, 50 - existing);

  const statuses = ["Pending", "Pending", "Donor Found", "Accepted", "Completed"];
  for (let i = 0; i < toInsert; i++) {
    const loc = CITIES[i % CITIES.length];
    const hospital = loc.hospitals[i % loc.hospitals.length];
    const requesterId = requesterIds[i % requesterIds.length];
    const bg = BLOOD_GROUPS[(i * 3) % BLOOD_GROUPS.length];
    const units = (i % 4) + 1;
    const emergency = i % 3 === 0 ? 1 : 0;
    const days = i % 6; // 0..5 days from today
    const requiredDate = dateOffset(days);
    const urgency = emergency || units >= 3 || days <= 1 ? "Critical" : "Normal";
    const status = statuses[i % statuses.length];

    const [res] = await pool.query(
      `INSERT INTO requests (requesterId, bloodGroup, units, hospital, city, requiredDate, emergency, urgency, status, lat, lng)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [requesterId, bg, units, hospital, loc.city, requiredDate, emergency, urgency, status, jitter(loc.lat, i + 11), jitter(loc.lng, i + 17)]
    );

    // Add a sample donor response for Donor Found / Accepted / Completed requests
    if (status !== "Pending" && donorIds.length > 0) {
      const donorId = donorIds[i % donorIds.length];
      await pool.query(
        "INSERT IGNORE INTO responses (requestId, donorId, message) VALUES (?, ?, ?)",
        [res.insertId, donorId, "Ready to donate, please coordinate with hospital blood bank."]
      );
    }
  }

  // 4. Add a couple sample reports if none exist
  const [repCount] = await pool.query("SELECT COUNT(*) AS count FROM reports");
  if (repCount[0].count === 0 && donorIds.length > 0) {
    const [firstReq] = await pool.query("SELECT id FROM requests LIMIT 1");
    if (firstReq.length > 0) {
      await pool.query(
        "INSERT INTO reports (reporterId, requestId, reason, status) VALUES (?, ?, ?, 'Open')",
        [donorIds[0], firstReq[0].id, "Hospital contact number did not answer — please verify."]
      );
    }
  }

  const [finalUsers] = await pool.query("SELECT role, COUNT(*) AS cnt FROM users GROUP BY role");
  const [finalReqs] = await pool.query("SELECT COUNT(*) AS cnt FROM requests");
  console.log("India seed complete!");
  console.log("Users by role:", finalUsers);
  console.log("Total requests:", finalReqs[0].cnt);
  process.exit(0);
}

seedIndia().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
