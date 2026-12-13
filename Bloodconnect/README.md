# BloodConnect

Blood Donor & Emergency Blood Finder built with **React + Vite**, **Node.js + Express**, **MySQL**, and **Leaflet** maps.

## Setup Instructions

1. **Start MySQL** (WAMP / XAMPP on `localhost:3306`, default user `root` with empty password).
2. **Install Dependencies & Build Frontend:**
   ```powershell
   npm install
   npm run build
   ```
3. **Seed Sample Data (30 Donors, 10 Requesters, 50 Requests across India):**
   ```powershell
   npm run seed
   ```
4. **Run the App:**
   ```powershell
   npm start
   ```
   Open **`http://localhost:3000`**.
   - For development hot-reload, run `npm run dev:server` and `npm run dev:client` in two terminals.

## Demo Accounts (Password: `1234`)
- **Requester:** `req@test.com`
- **Donor:** `donor@test.com`
- **Admin:** `admin@test.com`
