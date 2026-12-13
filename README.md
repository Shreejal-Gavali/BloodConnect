# BloodConnect — Blood Donor & Emergency Blood Finder

A full-stack web application built with **React + Vite**, **Node.js + Express**, **MySQL**, and **Leaflet** maps.

## Features
- **Role-Based Dashboards:** Separate workflows for **Requesters**, **Donors**, and **Administrators**.
- **Interactive India-Wide Maps:** Leaflet maps showing all donors (for Requesters), all blood requests (for Donors), and both maps side-by-side (for Admins), plus hospital pin-picking and Google Maps directions.
- **Urgency Classification:** Automatically classifies blood requests as **Critical** or **Normal** based on emergency flag, required units (`>= 3`), and required date.
- **Privacy & Security:** `bcryptjs` password hashing, JWT authentication, role-based route protection, and server-side donor contact privacy controls.
- **Admin Moderation:** Manage users, update blood request statuses, and resolve/dismiss reported activity.

## Setup & Run Instructions

1. **Start MySQL** (WAMP / XAMPP on `localhost:3306`, default `root` user with empty password).
   - *(Optional)* Set `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` environment variables if your MySQL config differs.
2. **Install Dependencies & Build Frontend:**
   ```powershell
   cd Bloodconnect
   npm install
   npm run build
   ```
3. **Seed Sample Data Across India (30 Donors, 10 Requesters, 50 Requests):**
   ```powershell
   npm run seed
   ```
4. **Start the Server:**
   ```powershell
   npm start
   ```
5. Open **`http://localhost:3000`** in your browser.

### Demo Accounts (Password: `1234`)
- **Requester:** `req@test.com`
- **Donor:** `donor@test.com`
- **Admin:** `admin@test.com`
