// Helper format Rupiah & tanggal hari ini
function formatRupiah(angka) {
  return "Rp " + Number(angka || 0).toLocaleString("id-ID");
}

function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

// State aplikasi
let activeCategory = "all";
let selectedServiceIds = ["hair-creambath"];
let selectedTime = "";

const categoryFiltersEl = document.getElementById("categoryFilters");
const servicesGridEl = document.getElementById("servicesGrid");
const selectedListEl = document.getElementById("selectedList");
const totalDurationEl = document.getElementById("totalDuration");
const totalPriceEl = document.getElementById("totalPrice");
const stylistSelectEl = document.getElementById("stylistSelect");
const bookingDateEl = document.getElementById("bookingDate");
const timeSlotsGridEl = document.getElementById("timeSlotsGrid");
const bookingFormEl = document.getElementById("bookingForm");
const myBookingsListEl = document.getElementById("myBookingsList");

bookingDateEl.min = getTodayISO();
bookingDateEl.value = getTodayISO();

// 1. Render menu layanan
function renderServices() {
  const list = SALON_SERVICES.filter(
    (s) => activeCategory === "all" || s.category === activeCategory
  );

  servicesGridEl.innerHTML = list
    .map((s) => {
      const isSelected = selectedServiceIds.includes(s.id);
      return `
        <article class="service-card ${isSelected ? "selected" : ""}">
          <div class="service-meta">${s.categoryLabel} • ${s.duration} menit</div>
          <h3>${s.name}</h3>
          <p style="font-size: 0.9rem; color: #475569; margin: 0;">${s.desc}</p>
          <div class="service-footer">
            <strong>${formatRupiah(s.price)}</strong>
            <button
              type="button"
              class="btn ${isSelected ? "btn-primary" : "btn-outline"}"
              data-service-id="${s.id}"
            >
              ${isSelected ? "✓ Terpilih" : "+ Pilih"}
            </button>
          </div>
        </article>
      `;
    })
    .join("");
}

// 2. Render ringkasan layanan terpilih & total harga
function renderSelected() {
  const items = SALON_SERVICES.filter((s) => selectedServiceIds.includes(s.id));

  if (items.length === 0) {
    selectedListEl.innerHTML = "<p>Belum ada layanan dipilih. Klik '+ Pilih' di menu atas.</p>";
    totalDurationEl.textContent = "0 menit";
    totalPriceEl.textContent = "Rp 0";
    return;
  }

  selectedListEl.innerHTML = items
    .map(
      (item) => `
      <div style="display:flex; justify-content:space-between; padding:0.45rem 0; border-bottom:1px solid #ede9fe;">
        <span>${item.name} (${item.duration}m)</span>
        <strong>${formatRupiah(item.price)}</strong>
      </div>
    `
    )
    .join("");

  const totalDur = items.reduce((sum, item) => sum + item.duration, 0);
  const totalRp = items.reduce((sum, item) => sum + item.price, 0);

  totalDurationEl.textContent = `${totalDur} menit`;
  totalPriceEl.textContent = formatRupiah(totalRp);
}

// 3. Ambil jam terisi dari MySQL & render tombol jam
async function renderTimeSlots() {
  const date = bookingDateEl.value;
  const stylist = stylistSelectEl.value;
  let takenSlots = [];

  try {
    const res = await fetch(
      `api.php?action=slots&date=${encodeURIComponent(date)}&stylist=${encodeURIComponent(stylist)}`
    );
    const data = await res.json();
    takenSlots = data.takenSlots || [];
  } catch {
    takenSlots = [];
  }

  const openSlots = [];
  timeSlotsGridEl.innerHTML = TIME_SLOTS.map((slot) => {
    const available = !takenSlots.includes(slot);
    if (available) openSlots.push(slot);
    const isActive = available && selectedTime === slot;

    return `
      <button
        type="button"
        class="slot-btn ${isActive ? "active" : ""}"
        data-slot="${slot}"
        ${available ? "" : "disabled"}
      >
        ${slot}
      </button>
    `;
  }).join("");

  if (!openSlots.includes(selectedTime)) {
    selectedTime = openSlots[0] || "";
    if (selectedTime) {
      const firstBtn = timeSlotsGridEl.querySelector(`[data-slot="${selectedTime}"]`);
      if (firstBtn) firstBtn.classList.add("active");
    }
  }
}

// 4. Cek reservasi pelanggan sendiri dari MySQL pakai Kode Booking
async function renderPublicLookup(codeQuery = "") {
  const code = codeQuery.trim().toUpperCase();
  if (!code) {
    myBookingsListEl.innerHTML = "";
    return;
  }

  try {
    const res = await fetch(`api.php?action=lookup&code=${encodeURIComponent(code)}`);
    const data = await res.json();
    const found = data.booking;

    if (!found) {
      myBookingsListEl.innerHTML = "<p style='color:#991b1b;'>Kode booking tidak ditemukan.</p>";
      return;
    }

    myBookingsListEl.innerHTML = `
      <div class="booking-item">
        <div>
          <strong>${found.booking_code} — ${found.client_name} (${found.status})</strong>
          <div style="font-size:0.9rem; color:#475569;">
            ${found.booking_date} jam ${found.booking_time} WIB • Terapis: ${found.stylist}
          </div>
          <div style="font-size:0.88rem; margin-top:0.2rem;">
            ${found.services_text} • <strong>${formatRupiah(found.total_price)}</strong>
          </div>
        </div>
        ${
          found.status === "Terjadwal"
            ? `<button type="button" class="btn btn-outline" data-cancel-id="${found.booking_code}">Batalkan</button>`
            : ""
        }
      </div>
    `;
  } catch {
    myBookingsListEl.innerHTML = "<p style='color:#991b1b;'>Gagal menghubungi server.</p>";
  }
}

// 5. Event listener
categoryFiltersEl.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-cat]");
  if (!btn) return;
  activeCategory = btn.getAttribute("data-cat");
  categoryFiltersEl.querySelectorAll(".filter-pill").forEach((b) => b.classList.remove("active"));
  btn.classList.add("active");
  renderServices();
});

servicesGridEl.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-service-id]");
  if (!btn) return;
  const id = btn.getAttribute("data-service-id");
  if (selectedServiceIds.includes(id)) {
    selectedServiceIds = selectedServiceIds.filter((item) => item !== id);
  } else {
    selectedServiceIds.push(id);
  }
  renderServices();
  renderSelected();
});

stylistSelectEl.addEventListener("change", renderTimeSlots);
bookingDateEl.addEventListener("change", renderTimeSlots);

timeSlotsGridEl.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-slot]");
  if (!btn || btn.disabled) return;
  selectedTime = btn.getAttribute("data-slot");
  renderTimeSlots();
});

bookingFormEl.addEventListener("submit", async (e) => {
  e.preventDefault();

  const items = SALON_SERVICES.filter((s) => selectedServiceIds.includes(s.id));
  if (items.length === 0) {
    alert("Pilih minimal 1 layanan terlebih dahulu.");
    return;
  }
  if (!selectedTime) {
    alert("Semua jam untuk terapis & tanggal ini sudah penuh.");
    return;
  }

  const clientName = document.getElementById("clientName").value.trim();
  const clientPhone = document.getElementById("clientPhone").value.trim();
  if (!clientName || !clientPhone) {
    alert("Nama dan nomor WhatsApp wajib diisi.");
    return;
  }

  try {
    const res = await fetch("api.php?action=create", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        clientName,
        clientPhone,
        stylist: stylistSelectEl.value,
        date: bookingDateEl.value,
        time: selectedTime,
        servicesText: items.map((i) => i.name).join(", "),
        totalPrice: items.reduce((sum, i) => sum + i.price, 0)
      })
    });

    const data = await res.json();
    if (!res.ok) {
      alert(data.error || "Gagal membuat reservasi.");
      renderTimeSlots();
      return;
    }

    const code = data.booking.booking_code;
    selectedServiceIds = [];
    bookingFormEl.reset();
    bookingDateEl.value = getTodayISO();

    renderServices();
    renderSelected();
    renderTimeSlots();
    document.getElementById("searchBookingCode").value = code;
    renderPublicLookup(code);

    alert(`Reservasi ${code} berhasil disimpan ke MySQL!`);
  } catch {
    alert("Tidak dapat terhubung ke server Apache/MySQL.");
  }
});

document.getElementById("checkBookingBtn").addEventListener("click", () => {
  renderPublicLookup(document.getElementById("searchBookingCode").value);
});

myBookingsListEl.addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-cancel-id]");
  if (!btn) return;
  const code = btn.getAttribute("data-cancel-id");

  await fetch("api.php?action=cancel_by_code", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code })
  });

  renderPublicLookup(code);
  renderTimeSlots();
});

// Jalankan pertama kali
renderServices();
renderSelected();
renderTimeSlots();