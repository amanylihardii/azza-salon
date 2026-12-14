const loginCard = document.getElementById("loginCard");
const adminDashboard = document.getElementById("adminDashboard");
const adminSummary = document.getElementById("adminSummary");
const adminBookingsList = document.getElementById("adminBookingsList");

function formatRupiah(angka) {
  return "Rp " + Number(angka || 0).toLocaleString("id-ID");
}

async function checkAndRenderAdmin() {
  const statusRes = await fetch("api.php?action=admin_status");
  const statusData = await statusRes.json();

  loginCard.style.display = statusData.loggedIn ? "none" : "block";
  adminDashboard.style.display = statusData.loggedIn ? "block" : "none";
  if (!statusData.loggedIn) return;

  const listRes = await fetch("api.php?action=admin_list");
  const listData = await listRes.json();
  const bookings = listData.bookings || [];

  const aktif = bookings.filter((b) => b.status === "Terjadwal" || b.status === "Check-In").length;
  const omzet = bookings
    .filter((b) => b.status !== "Dibatalkan")
    .reduce((sum, b) => sum + Number(b.total_price || 0), 0);

  adminSummary.innerHTML = `
    <div class="card"><small>Total Reservasi</small><h3 style="margin:0.3rem 0 0;">${bookings.length}</h3></div>
    <div class="card"><small>Antrean Aktif</small><h3 style="margin:0.3rem 0 0;">${aktif}</h3></div>
    <div class="card"><small>Estimasi Pendapatan</small><h3 style="margin:0.3rem 0 0;">${formatRupiah(omzet)}</h3></div>
  `;

  if (bookings.length === 0) {
    adminBookingsList.innerHTML = "<div class='card'>Belum ada reservasi di database.</div>";
    return;
  }

  adminBookingsList.innerHTML = bookings
    .map(
      (b) => `
      <div class="booking-item">
        <div>
          <strong>${b.booking_code} — ${b.client_name} (${b.client_phone}) [${b.status}]</strong>
          <div style="font-size:0.9rem; color:#475569;">
            ${b.booking_date} jam ${b.booking_time} WIB • Terapis: ${b.stylist}
          </div>
          <div style="font-size:0.88rem; margin-top:0.2rem;">
            ${b.services_text} • <strong>${formatRupiah(b.total_price)}</strong>
          </div>
        </div>
        <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
          ${
            b.status === "Terjadwal"
              ? `<button type="button" class="btn btn-primary" data-status="${b.booking_code}:Check-In">Check-In</button>`
              : ""
          }
          ${
            b.status === "Check-In" || b.status === "Terjadwal"
              ? `<button type="button" class="btn btn-primary" data-status="${b.booking_code}:Selesai">Selesai</button>
                 <button type="button" class="btn btn-outline" data-status="${b.booking_code}:Dibatalkan">Batalkan</button>`
              : ""
          }
        </div>
      </div>
    `
    )
    .join("");
}

document.getElementById("adminLoginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const pin = document.getElementById("adminPinInput").value;
  const res = await fetch("api.php?action=admin_login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ pin })
  });

  if (!res.ok) {
    alert("PIN Admin salah!");
    return;
  }

  document.getElementById("adminPinInput").value = "";
  checkAndRenderAdmin();
});

document.getElementById("logoutBtn").addEventListener("click", async () => {
  await fetch("api.php?action=admin_logout", { method: "POST" });
  checkAndRenderAdmin();
});

adminBookingsList.addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-status]");
  if (!btn) return;
  const [code, status] = btn.getAttribute("data-status").split(":");

  await fetch("api.php?action=admin_update_status", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code, status })
  });

  checkAndRenderAdmin();
});

checkAndRenderAdmin();