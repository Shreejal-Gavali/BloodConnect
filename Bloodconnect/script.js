let me = null;

function show(id) {
  ["authBox", "reqBox", "donorBox", "adminBox"].forEach(x => {
    document.getElementById(x).classList.toggle("hide", x !== id);
  });
}

function setHeader() {
  const bar = document.getElementById("userBar");
  if (!me) return (bar.innerHTML = "");
  bar.innerHTML = `${me.name} (${me.role}) <button onclick="logout()">Logout</button>`;
}

function logout() {
  me = null;
  setHeader();
  show("authBox");
}

async function login() {
  const res = await fetch("/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: lEmail.value, password: lPass.value })
  });
  if (!res.ok) return alert("Invalid credentials");
  me = await res.json();
  openDashboard();
}

async function register() {
  const res = await fetch("/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: rName.value, email: rEmail.value, password: rPass.value,
      role: rRole.value, bloodGroup: rBlood.value, city: rCity.value, contact: rContact.value
    })
  });
  const data = await res.json();
  if (!res.ok) return alert(data.error);
  me = data;
  openDashboard();
}

function openDashboard() {
  setHeader();
  if (me.role === "requester") { show("reqBox"); loadDonors(); loadRequests("reqList"); }
  if (me.role === "donor") {
    show("donorBox");
    pBlood.value = me.bloodGroup || "";
    pCity.value = me.city || "";
    pContact.value = me.contact || "";
    pAvail.checked = !!me.available;
    pShare.checked = !!me.shareContact;
    loadRequests("donorReqList");
  }
  if (me.role === "admin") { show("adminBox"); loadRequests("adminReqList"); loadUsers(); }
}

async function createRequest() {
  const res = await fetch("/requests", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      requesterName: me.name, bloodGroup: reqBlood.value, units: reqUnits.value,
      hospital: reqHospital.value, city: reqCity.value, emergency: reqEmerg.checked
    })
  });
  const d = await res.json();
  alert("Created (" + d.urgency + ")");
  loadRequests("reqList");
}

async function loadDonors() {
  const rows = await (await fetch("/donors")).json();
  const b = fBlood.value.trim().toUpperCase();
  const c = fCity.value.trim().toLowerCase();
  const filtered = rows.filter(u =>
    u.available &&
    (!b || (u.bloodGroup || "").toUpperCase().includes(b)) &&
    (!c || (u.city || "").toLowerCase().includes(c))
  );
  donorList.innerHTML = filtered.map(u => `
    <div class="card">
      <b>${u.name}</b> (${u.bloodGroup}) - ${u.city}<br>
      Contact: ${u.shareContact ? u.contact : "Hidden"}
    </div>
  `).join("") || "<p>No donors found.</p>";
}

async function saveProfile() {
  me = await (await fetch("/profile/" + me.id, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      bloodGroup: pBlood.value, city: pCity.value, contact: pContact.value,
      available: pAvail.checked, shareContact: pShare.checked
    })
  })).json();
  alert("Saved");
  loadRequests("donorReqList");
}

async function loadRequests(targetId) {
  const rows = await (await fetch("/requests")).json();
  document.getElementById(targetId).innerHTML = rows.map(r => {
    const resText = (r.responses || []).map(x => `${x.name} (${x.contact})`).join(", ") || "None";
    let actions = "";
    if (me.role === "donor" && r.status !== "Completed" && r.status !== "Cancelled") {
      actions += `<button onclick="respond(${r.id})">Donate</button>`;
    }
    if (me.role === "requester" || me.role === "admin") {
      actions += `
        <button onclick="setStatus(${r.id}, 'Accepted')">Accept</button>
        <button onclick="setStatus(${r.id}, 'Completed')">Fulfilled</button>
        <button onclick="setStatus(${r.id}, 'Cancelled')">Cancel</button>
      `;
    }
    return `
      <div class="card ${r.urgency === "Critical" ? "crit" : ""}">
        <b>${r.bloodGroup}</b> (${r.units} units) - ${r.hospital}, ${r.city}<br>
        Priority: <b>${r.urgency}</b> | Status: <b>${r.status}</b> | By: ${r.requesterName}<br>
        Responses: ${resText}<br>
        ${actions}
      </div>
    `;
  }).join("");
}

async function respond(id) {
  await fetch("/requests/" + id + "/respond", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: me.name, contact: me.shareContact ? me.contact : "Hidden" })
  });
  alert("Response sent");
  loadRequests("donorReqList");
}

async function setStatus(id, status) {
  await fetch("/requests/" + id + "/status", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status })
  });
  loadRequests(me.role === "admin" ? "adminReqList" : "reqList");
}

async function loadUsers() {
  const rows = await (await fetch("/users")).json();
  adminUserList.innerHTML = rows.map(u => `
    <div class="card">
      ${u.name} (${u.email}) - ${u.role} ${u.bloodGroup || ""}
      ${u.role !== "admin" ? `<button onclick="delUser(${u.id})">Delete</button>` : ""}
    </div>
  `).join("");
}

async function delUser(id) {
  await fetch("/users/" + id, { method: "DELETE" });
  loadUsers();
}
