/* ---------- Scroll-driven football frames (Dark & Light Theme) ---------- */
const DARK_TOTAL = 186;
const LIGHT_TOTAL = 148;
const darkFramePath = (i) => `../assets/footballframes/ezgif-frame-${String(i + 1).padStart(3, "0")}.jpg`;
const lightFramePath = (i) => `../assets/lightthemes/footballframes/ezgif-frame-${String(i + 1).padStart(3, "0")}.jpg`;

const canvas = document.getElementById("frames");
const ctx = canvas.getContext("2d", { alpha: false });
const venuesSection = document.getElementById("venues");
const smooth = !matchMedia("(prefers-reduced-motion: reduce)").matches;

let isLightTheme = false;
let current = 0;
let target = 0;
let drawn = null;
let darkDone = 0;
let lightDone = 0;

function createFrameSet(total, pathFn, onProgress) {
  return Array.from({ length: total }, (_, i) => {
    const img = new Image();
    img.onload = img.onerror = () => {
      onProgress();
      drawn = null;
    };
    img.src = pathFn(i);
    return img;
  });
}

function updateLoader() {
  const total = isLightTheme ? LIGHT_TOTAL : DARK_TOTAL;
  const done = isLightTheme ? lightDone : darkDone;
  const pct = Math.min(100, Math.round((done / total) * 100));
  document.getElementById("percent").textContent = pct;
  document.getElementById("loader").hidden = done >= total;
}

const darkImages = createFrameSet(DARK_TOTAL, darkFramePath, () => {
  darkDone++;
  if (!isLightTheme) updateLoader();
});

const lightImages = createFrameSet(LIGHT_TOTAL, lightFramePath, () => {
  lightDone++;
  if (isLightTheme) updateLoader();
});

function getActiveFrames() {
  return isLightTheme ? lightImages : darkImages;
}

function getActiveTotal() {
  return isLightTheme ? LIGHT_TOTAL : DARK_TOTAL;
}

function nearest(i) {
  const imgs = getActiveFrames();
  const total = imgs.length;
  for (let d = 0; d < total; d++) {
    for (const img of [imgs[i - d], imgs[i + d]]) {
      if (img && img.complete && img.naturalWidth) return img;
    }
  }
}

function draw() {
  const total = getActiveTotal();
  const idx = Math.min(total - 1, Math.max(0, Math.round(current)));
  const img = nearest(idx);
  if (!img || img === drawn) return;

  const w = canvas.width;
  const h = canvas.height;
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const iw = img.naturalWidth * scale;
  const ih = img.naturalHeight * scale;
  const x = Math.min(0, Math.max(w - iw, w / 2 - iw * 0.5));

  ctx.drawImage(img, x, (h - ih) / 2, iw, ih);
  drawn = img;
}

function resize() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = canvas.clientWidth * dpr;
  canvas.height = canvas.clientHeight * dpr;
  drawn = null;
  onScroll();
}

function onScroll() {
  const end = venuesSection.offsetTop;
  const progress = end > 0 ? Math.min(1, Math.max(0, scrollY / end)) : 0;
  target = progress * (getActiveTotal() - 1);
  document.getElementById("bar").style.transform = `scaleX(${progress})`;
  const nav = document.querySelector(".nav");
  if (nav) nav.classList.toggle("is-hidden", end > 0 && scrollY >= end - 90);
}

function tick() {
  current += (target - current) * (smooth ? 0.18 : 1);
  draw();
  requestAnimationFrame(tick);
}

/* ---------- Theme toggle (synced with qc-theme & video frames) ---------- */
(() => {
  const root = document.documentElement;
  const tb = document.getElementById("theme");

  function applyTheme(light) {
    const prevTotal = getActiveTotal();
    const progress = prevTotal > 1 ? current / (prevTotal - 1) : 0;

    isLightTheme = light;
    root.dataset.theme = light ? "light" : "dark";
    if (tb) {
      tb.textContent = light ? "☾" : "☀";
      const label = light ? "Switch to dark theme" : "Switch to light theme";
      tb.setAttribute("aria-label", label);
      tb.title = label;
    }

    const nextTotal = getActiveTotal();
    current = progress * (nextTotal - 1);
    onScroll();
    drawn = null;
    updateLoader();
    draw();
  }

  let saved = null;
  try { saved = localStorage.getItem("qc-theme"); } catch {}
  applyTheme(saved === "light");

  if (tb) {
    tb.addEventListener("click", () => {
      applyTheme(!isLightTheme);
      try { localStorage.setItem("qc-theme", isLightTheme ? "light" : "dark"); } catch {}
    });
  }

  document.addEventListener(
    "click",
    (e) => {
      const btn = e.target.closest(".btn, .theme-btn");
      if (!btn || btn.disabled) return;
      const r = btn.getBoundingClientRect();
      const x = e.clientX || r.left + r.width / 2;
      const y = e.clientY || r.top + r.height / 2;
      const wave = document.createElement("span");
      wave.className = "ripple";
      wave.style.left = `${x - r.left}px`;
      wave.style.top = `${y - r.top}px`;
      btn.appendChild(wave);
      setTimeout(() => wave.remove(), 680);
    },
    true
  );
})();

/* ---------- Animated story headlines ---------- */
function initStoryAnimations() {
  const blocks = document.querySelectorAll(".story-block");

  blocks.forEach((block) => {
    const heading = block.querySelector("h1, h2");
    if (!heading) return;

    const mode = block.dataset.anim;
    const text = heading.textContent.trim();
    heading.textContent = "";

    if (mode === "char-bounce") {
      let idx = 0;
      const words = text.split(" ");
      words.forEach((word, wIdx) => {
        const wrap = document.createElement("span");
        wrap.style.display = "inline-block";
        wrap.style.whiteSpace = "nowrap";

        for (const ch of word) {
          const span = document.createElement("span");
          span.className = "char";
          span.style.setProperty("--i", String(idx++));
          span.textContent = ch;
          wrap.appendChild(span);
        }

        heading.appendChild(wrap);
        if (wIdx < words.length - 1) {
          const sp = document.createElement("span");
          sp.className = "word-space";
          sp.textContent = "\u00A0";
          heading.appendChild(sp);
        }
      });
    } else {
      const words = text.split(" ");
      words.forEach((word, idx) => {
        const span = document.createElement("span");
        span.className = "word";
        span.style.setProperty("--i", String(idx));
        span.textContent = word;
        heading.appendChild(span);

        if (idx < words.length - 1) {
          const sp = document.createElement("span");
          sp.className = "word-space";
          sp.textContent = "\u00A0";
          heading.appendChild(sp);
        }
      });
    }
  });

  if (!("IntersectionObserver" in window)) {
    blocks.forEach((b) => b.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        entry.target.classList.toggle("is-visible", entry.isIntersecting);
      });
    },
    { threshold: 0.25 }
  );

  blocks.forEach((b) => observer.observe(b));
}

addEventListener("scroll", onScroll, { passive: true });
addEventListener("resize", resize);
initStoryAnimations();
resize();
tick();

/* ---------- Football Pitches Data & Booking Flow ---------- */
const EQUIPMENT_COST = 500;
const FREEZE_DURATION_MS = 10 * 60 * 1000;
const $ = (id) => document.getElementById(id);

function todayStr() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatHour(h) {
  const period = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:00 ${period}`;
}

const venues = [
  {
    id: "floodlight-5s",
    name: "Floodlight 5s Cage",
    address: "14 Station Road, Gauripada, Kalyan West",
    area: "Station Road",
    lat: 19.2437,
    lon: 73.1282,
    type: "5-a-side",
    price: 1200,
    openHour: 11,
    closeHour: 19,
    amenities: ["LED Floodlights", "FIFA Quality Turf", "Drinking Water", "Parking", "Washroom"],
    images: [
      "../assets/pitches/pitch-2.jpg",
      "../assets/footballframes/ezgif-frame-001.jpg",
      "../assets/footballframes/ezgif-frame-135.jpg",
      "../assets/footballframes/ezgif-frame-170.jpg"
    ],
    bookedByDate: { [todayStr()]: [14] },
    blockedByDate: { [todayStr()]: [16] }
  },
  {
    id: "north-stand",
    name: "North Stand Arena",
    address: "22 College Road, Near Sports Complex, Kalyan",
    area: "College Road",
    lat: 19.2392,
    lon: 73.1348,
    type: "7-a-side",
    price: 1800,
    openHour: 11,
    closeHour: 22,
    amenities: ["Pro Floodlights", "Changing Rooms", "Dugout Bench", "Parking", "First Aid"],
    images: [
      "../assets/footballframes/ezgif-frame-170.jpg",
      "../assets/pitches/pitch-2.jpg",
      "../assets/footballframes/ezgif-frame-001.jpg"
    ],
    bookedByDate: { [todayStr()]: [18, 19] },
    blockedByDate: { [todayStr()]: [15] }
  },
  {
    id: "matchday-stadium",
    name: "Matchday Stadium Turf",
    address: "Plot 8, Market Yard Ring Road, Kalyan East",
    area: "Market Yard",
    lat: 19.2325,
    lon: 73.1442,
    type: "Full pitch",
    price: 3200,
    openHour: 10,
    closeHour: 21,
    amenities: ["Stadium Floodlights", "Locker Rooms", "Scoreboard", "Cafeteria", "Free Parking"],
    images: [
      "../assets/footballframes/ezgif-frame-135.jpg",
      "../assets/footballframes/ezgif-frame-001.jpg",
      "../assets/footballframes/ezgif-frame-075.jpg",
      "../assets/footballframes/ezgif-frame-186.jpg"
    ],
    bookedByDate: { [todayStr()]: [17] },
    blockedByDate: { [todayStr()]: [13] }
  },
  {
    id: "box-to-box",
    name: "Box-to-Box Turf",
    address: "Lake View Promenade, Sector 4, Thane",
    area: "Lake View",
    lat: 19.2183,
    lon: 72.9781,
    type: "5-a-side",
    price: 1100,
    openHour: 11,
    closeHour: 19,
    amenities: ["Cushioned Turf", "Floodlights", "Water Cooler", "Washroom"],
    images: [
      "../assets/footballframes/ezgif-frame-060.jpg",
      "../assets/footballframes/ezgif-frame-001.jpg",
      "../assets/footballframes/ezgif-frame-170.jpg"
    ],
    bookedByDate: { [todayStr()]: [15] },
    blockedByDate: {}
  },
  {
    id: "green-pitch",
    name: "Green Pitch Ground",
    address: "Highway Junction Sports Park, Bhiwandi Bypass",
    area: "Highway Junction",
    lat: 19.2813,
    lon: 73.0483,
    type: "Full pitch",
    price: 2800,
    openHour: 9,
    closeHour: 21,
    amenities: ["Full 11v11 Pitch", "Floodlights", "Showers", "Parking", "Spectator Stand"],
    images: [
      "../assets/footballframes/ezgif-frame-186.jpg",
      "../assets/footballframes/ezgif-frame-045.jpg",
      "../assets/footballframes/ezgif-frame-135.jpg"
    ],
    bookedByDate: { [todayStr()]: [16, 17] },
    blockedByDate: { [todayStr()]: [14] }
  },
  {
    id: "marina-turf-chennai",
    name: "Marina Turf Club",
    address: "19 Besant Avenue, Adyar, Chennai",
    area: "Chennai",
    lat: 13.0012,
    lon: 80.2667,
    type: "5-a-side",
    price: 1300,
    openHour: 11,
    closeHour: 22,
    amenities: ["LED Floodlights", "Coastal Breeze Turf", "Parking", "Washroom"],
    images: [
      "../assets/pitches/pitch-2.jpg",
      "../assets/footballframes/ezgif-frame-001.jpg",
      "../assets/footballframes/ezgif-frame-135.jpg"
    ],
    bookedByDate: { [todayStr()]: [18] },
    blockedByDate: {}
  },
  {
    id: "anna-nagar-arena",
    name: "Anna Nagar Kickoff Arena",
    address: "2nd Avenue, Anna Nagar West, Chennai",
    area: "Chennai",
    lat: 13.0850,
    lon: 80.2101,
    type: "7-a-side",
    price: 1900,
    openHour: 10,
    closeHour: 22,
    amenities: ["FIFA Quality Turf", "Dugout Bench", "Drinking Water", "Parking"],
    images: [
      "../assets/footballframes/ezgif-frame-170.jpg",
      "../assets/pitches/pitch-2.jpg",
      "../assets/footballframes/ezgif-frame-001.jpg"
    ],
    bookedByDate: { [todayStr()]: [19] },
    blockedByDate: { [todayStr()]: [15] }
  },
  {
    id: "bandra-turf-mumbai",
    name: "Bandra Bay Turf",
    address: "Carter Road Promenade, Bandra West, Mumbai",
    area: "Mumbai",
    lat: 19.0626,
    lon: 72.8214,
    type: "5-a-side",
    price: 1600,
    openHour: 11,
    closeHour: 23,
    amenities: ["Pro Floodlights", "Changing Rooms", "Parking", "Cafeteria"],
    images: [
      "../assets/footballframes/ezgif-frame-001.jpg",
      "../assets/pitches/pitch-2.jpg",
      "../assets/footballframes/ezgif-frame-170.jpg"
    ],
    bookedByDate: { [todayStr()]: [20] },
    blockedByDate: {}
  }
];

const cardImageIndex = new Map(venues.map((v) => [v.id, 0]));

// Populate time filter dropdown (11 AM to 7 PM range across venues)
const allHours = new Set();
venues.forEach((v) => {
  for (let h = v.openHour; h < v.closeHour; h++) allHours.add(h);
});
[...allHours]
  .sort((a, b) => a - b)
  .forEach((h) => $("slot").add(new Option(formatHour(h), String(h))));

function showToast(msg) {
  const toast = $("toast");
  toast.textContent = msg;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2800);
}

function getLocationToken() {
  const raw = ($("locationSearch") ? $("locationSearch").value : "").trim().toLowerCase();
  if (!raw || raw === "all locations" || raw === "near you") return "";
  return raw.split(",")[0].trim();
}

function syncClearLocBtn() {
  const btn = $("clearLocBtn");
  const input = $("locationSearch");
  if (btn && input) btn.classList.toggle("hidden", input.value.trim().length === 0);
}

function renderList() {
  const q = $("search").value.trim().toLowerCase();
  const loc = getLocationToken();
  const type = $("type").value;
  const hourFilter = $("slot").value ? Number($("slot").value) : null;

  const found = venues.filter((v) => {
    const matchesText = `${v.name} ${v.address} ${v.area}`.toLowerCase().includes(q);
    const matchesLoc = !loc || `${v.address} ${v.area}`.toLowerCase().includes(loc);
    const matchesType = !type || v.type === type;
    const matchesHour = hourFilter === null || (hourFilter >= v.openHour && hourFilter < v.closeHour);
    return matchesText && matchesLoc && matchesType && matchesHour;
  });

  $("count").textContent = `${found.length} ${found.length === 1 ? "pitch" : "pitches"} found${loc ? ` in "${loc}"` : ""}`;

  $("list").innerHTML =
    found
      .map((v) => {
        const imgIdx = cardImageIndex.get(v.id) || 0;
        return `
      <li class="pitch-card" data-venue-id="${v.id}">
        <div class="card-carousel">
          <img src="${v.images[imgIdx]}" alt="${v.name} photo ${imgIdx + 1}" />
          <button type="button" class="carousel-arrow carousel-arrow--prev" data-card-prev="${v.id}" aria-label="Previous photo">&#8249;</button>
          <button type="button" class="carousel-arrow carousel-arrow--next" data-card-next="${v.id}" aria-label="Next photo">&#8250;</button>
        </div>
        <div class="card-body">
          <div class="card-meta-row">
            <h3>${v.name}</h3>
            <span class="price">₹${v.price}/hr</span>
          </div>
          <p class="card-address">${v.address}</p>
          <p class="card-hours">Open ${formatHour(v.openHour)} – ${formatHour(v.closeHour)}</p>
          <div class="card-footer">
            <span class="format-pill">${v.type}</span>
            <button type="button" class="btn btn-sm" data-view-id="${v.id}">View</button>
          </div>
        </div>
      </li>`;
      })
      .join("") || `<li class="empty">No pitches match. Try another area or time.</li>`;
}

// Card carousel & View button delegation
$("list").addEventListener("click", (e) => {
  const prevId = e.target.dataset.cardPrev;
  const nextId = e.target.dataset.cardNext;
  const viewId = e.target.dataset.viewId;

  if (prevId || nextId) {
    const id = prevId || nextId;
    const venue = venues.find((v) => v.id === id);
    if (!venue) return;
    const cur = cardImageIndex.get(id) || 0;
    const next = prevId
      ? (cur - 1 + venue.images.length) % venue.images.length
      : (cur + 1) % venue.images.length;
    cardImageIndex.set(id, next);
    const card = e.target.closest(".pitch-card");
    const imgEl = card.querySelector(".card-carousel img");
    imgEl.src = venue.images[next];
    imgEl.alt = `${venue.name} photo ${next + 1}`;
    return;
  }

  if (viewId) {
    const venue = venues.find((v) => v.id === viewId);
    if (venue) openVenueModal(venue);
  }
});

/* ---------- Modal: Venue Details & Slot Booking ---------- */
const modal = $("venueModal");
let activeVenue = null;
let modalImgIdx = 0;
let durationHours = 1;
let frozenHours = []; // array of starting hours currently frozen for activeVenue + selectedDate
let pendingConfirmHour = null;
let freezeExpiresAt = null;
let freezeIntervalId = null;

function renderModalCarousel() {
  if (!activeVenue) return;
  $("modalImg").src = activeVenue.images[modalImgIdx];
  $("modalImg").alt = `${activeVenue.name} photo ${modalImgIdx + 1}`;

  $("modalDots").innerHTML = activeVenue.images
    .map(
      (_, idx) =>
        `<button type="button" class="carousel-dot ${idx === modalImgIdx ? "is-active" : ""}" data-dot-idx="${idx}" aria-label="Image ${idx + 1}"></button>`
    )
    .join("");
}

function openVenueModal(venue) {
  activeVenue = venue;
  modalImgIdx = cardImageIndex.get(venue.id) || 0;

  $("modalFormat").textContent = venue.type;
  $("modalTitle").textContent = venue.name;
  $("modalAddress").textContent = venue.address;
  $("modalPrice").textContent = `₹${venue.price}/hr`;
  $("modalHours").textContent = `Open ${formatHour(venue.openHour)} – ${formatHour(venue.closeHour)}`;
  $("modalAmenities").innerHTML = venue.amenities.map((a) => `<span class="amenity-chip">${a}</span>`).join("");
  const lat = venue.lat ?? 19.0760;
  const lon = venue.lon ?? 72.8777;
  const dLon = 0.012;
  const dLat = 0.008;
  const bbox = `${(lon - dLon).toFixed(4)},${(lat - dLat).toFixed(4)},${(lon + dLon).toFixed(4)},${(lat + dLat).toFixed(4)}`;
  $("modalDirections").href = `https://www.openstreetmap.org/directions?to=${lat}%2C${lon}`;
  if ($("modalMap")) {
    $("modalMap").src = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat},${lon}`;
  }

  renderModalCarousel();
  $("viewDetails").classList.remove("hidden");
  $("viewBooking").classList.add("hidden");
  $("viewReceipt")?.classList.add("hidden");
  $("viewTicket")?.classList.add("hidden");
  modal.showModal();
}

$("modalPrev").addEventListener("click", () => {
  if (!activeVenue) return;
  modalImgIdx = (modalImgIdx - 1 + activeVenue.images.length) % activeVenue.images.length;
  renderModalCarousel();
});

$("modalNext").addEventListener("click", () => {
  if (!activeVenue) return;
  modalImgIdx = (modalImgIdx + 1) % activeVenue.images.length;
  renderModalCarousel();
});

$("modalDots").addEventListener("click", (e) => {
  const idx = e.target.dataset.dotIdx;
  if (idx === undefined) return;
  modalImgIdx = Number(idx);
  renderModalCarousel();
});

$("modalClose").addEventListener("click", () => {
  clearFreezeState();
  modal.close();
});

modal.addEventListener("close", () => {
  clearFreezeState();
});

$("openBookingBtn").addEventListener("click", () => {
  if (!activeVenue) return;
  $("bookingTitle").textContent = activeVenue.name;
  $("bookingHours").textContent = `Open ${formatHour(activeVenue.openHour)} – ${formatHour(activeVenue.closeHour)} · ₹${activeVenue.price}/hr`;

  const dateInput = $("bookingDate");
  const today = todayStr();
  dateInput.min = today;
  dateInput.value = today;

  durationHours = 1;
  $("durValue").textContent = "1 hr";
  $("equipmentToggle").checked = false;
  $("equipmentDetails").classList.add("hidden");
  clearFreezeState();

  $("viewDetails").classList.add("hidden");
  $("viewBooking").classList.remove("hidden");
  renderSlots();
  updateBill();
});

$("backToDetailsBtn").addEventListener("click", () => {
  clearFreezeState();
  $("viewBooking").classList.add("hidden");
  $("viewDetails").classList.remove("hidden");
});

function clearFreezeState() {
  frozenHours = [];
  pendingConfirmHour = null;
  freezeExpiresAt = null;
  if (freezeIntervalId) {
    clearInterval(freezeIntervalId);
    freezeIntervalId = null;
  }
  $("freezeBanner").classList.add("hidden");
  if ($("freezeConfirmModal").open) {
    $("freezeConfirmModal").close();
  }
}

function startFreezeTimer() {
  freezeExpiresAt = Date.now() + FREEZE_DURATION_MS;
  $("freezeBanner").classList.remove("hidden");

  if (freezeIntervalId) clearInterval(freezeIntervalId);
  const updateTimer = () => {
    const remaining = Math.max(0, freezeExpiresAt - Date.now());
    const mins = Math.floor(remaining / 60000);
    const secs = Math.floor((remaining % 60000) / 1000);
    $("freezeTimer").textContent = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;

    if (remaining <= 0) {
      clearFreezeState();
      renderSlots();
      updateBill();
      showToast("10-minute slot freeze expired. Please select again.");
    }
  };

  updateTimer();
  freezeIntervalId = setInterval(updateTimer, 1000);
}

function getSubSlotStatus(venue, dateStr, hour) {
  const now = new Date();
  const isToday = dateStr === todayStr();

  // If today and hour <= current running hour (e.g., at 12:30, 12:00 & 11:00 are blocked as past/ongoing)
  if (isToday && hour <= now.getHours()) {
    return "past";
  }
  if ((venue.bookedByDate[dateStr] || []).includes(hour)) {
    return "booked";
  }
  if ((venue.blockedByDate[dateStr] || []).includes(hour)) {
    return "blocked";
  }
  return "available";
}

function getBlockStatus(venue, dateStr, startHour, span) {
  const statuses = [];
  for (let h = startHour; h < startHour + span; h++) {
    statuses.push(getSubSlotStatus(venue, dateStr, h));
  }
  if (statuses.includes("past")) return "past";
  if (statuses.includes("booked")) return "booked";
  if (statuses.includes("blocked")) return "blocked";
  if (frozenHours.includes(startHour)) return "selected";
  return "available";
}

function renderSlots() {
  if (!activeVenue) return;
  const dateStr = $("bookingDate").value || todayStr();
  const grid = $("slotsGrid");
  const blocks = [];

  for (let h = activeVenue.openHour; h + durationHours <= activeVenue.closeHour; h += durationHours) {
    const status = getBlockStatus(activeVenue, dateStr, h, durationHours);
    const label = `${formatHour(h)} – ${formatHour(h + durationHours)}`;
    const statusText =
      status === "available"
        ? "Available"
        : status === "selected"
        ? "Frozen (Selected)"
        : status === "booked"
        ? "Booked"
        : status === "blocked"
        ? "Blocked"
        : "Past / Ongoing";

    const disabled = status === "booked" || status === "blocked" || status === "past";

    blocks.push(`
      <button
        type="button"
        class="slot-btn slot-btn--${status}"
        data-slot-hour="${h}"
        data-slot-status="${status}"
        ${disabled ? "disabled" : ""}
      >
        <span>${label}</span>
        <small>${statusText}</small>
      </button>
    `);
  }

  grid.innerHTML = blocks.join("") || `<p class="empty">No ${durationHours}-hour slots fit in operating hours.</p>`;
}

function updateBill() {
  if (!activeVenue) return;
  const count = frozenHours.length;
  const pitchCost = count * durationHours * activeVenue.price;
  const equipCost = $("equipmentToggle").checked ? EQUIPMENT_COST : 0;
  const total = pitchCost + equipCost;

  $("billSlotCount").textContent = String(count);
  $("billSlotPlural").textContent = count === 1 ? "" : "s";
  $("billPitchCost").textContent = `₹${pitchCost}`;
  $("billEquipCost").textContent = `₹${equipCost}`;
  $("billTotal").textContent = `₹${total}`;

  const payBtn = $("payNowBtn");
  payBtn.disabled = count === 0;
  payBtn.textContent = count > 0 ? `Pay ₹${total} & Confirm` : "Pay & Confirm";
}

$("bookingDate").addEventListener("change", () => {
  clearFreezeState();
  renderSlots();
  updateBill();
});

$("durMinus").addEventListener("click", () => {
  if (durationHours <= 1) return;
  durationHours -= 1;
  $("durValue").textContent = `${durationHours} hr`;
  clearFreezeState();
  renderSlots();
  updateBill();
});

$("durPlus").addEventListener("click", () => {
  if (!activeVenue) return;
  const maxSpan = Math.min(4, activeVenue.closeHour - activeVenue.openHour);
  if (durationHours >= maxSpan) return;
  durationHours += 1;
  $("durValue").textContent = `${durationHours} hr`;
  clearFreezeState();
  renderSlots();
  updateBill();
});

$("equipmentToggle").addEventListener("change", () => {
  $("equipmentDetails").classList.toggle("hidden", !$("equipmentToggle").checked);
  updateBill();
});

$("slotsGrid").addEventListener("click", (e) => {
  const btn = e.target.closest(".slot-btn");
  if (!btn || btn.disabled) return;

  const hour = Number(btn.dataset.slotHour);
  const status = btn.dataset.slotStatus;

  if (status === "selected") {
    frozenHours = frozenHours.filter((h) => h !== hour);
    if (frozenHours.length === 0) {
      clearFreezeState();
    }
    renderSlots();
    updateBill();
    return;
  }

  pendingConfirmHour = hour;
  $("freezeConfirmText").textContent = `Do you want to book ${formatHour(hour)} – ${formatHour(hour + durationHours)} at ${activeVenue.name} so we can freeze it for 10 minutes?`;
  $("freezeConfirmModal").showModal();
});

$("cancelFreezeBtn").addEventListener("click", () => {
  pendingConfirmHour = null;
  $("freezeConfirmModal").close();
});

$("confirmFreezeBtn").addEventListener("click", () => {
  if (pendingConfirmHour === null) return;
  if (!frozenHours.includes(pendingConfirmHour)) {
    frozenHours.push(pendingConfirmHour);
  }
  pendingConfirmHour = null;
  $("freezeConfirmModal").close();
  startFreezeTimer();
  renderSlots();
  updateBill();
});

$("clearFrozenBtn").addEventListener("click", () => {
  clearFreezeState();
  renderSlots();
  updateBill();
});

$("payNowBtn").addEventListener("click", () => {
  if (!activeVenue || frozenHours.length === 0) return;

  const payBtn = $("payNowBtn");
  const method = $("paymentMethod").value;
  payBtn.disabled = true;
  payBtn.textContent = `Processing ${method}...`;

  setTimeout(() => {
    const dateStr = $("bookingDate").value || todayStr();
    if (!activeVenue.bookedByDate[dateStr]) {
      activeVenue.bookedByDate[dateStr] = [];
    }

    frozenHours.forEach((startH) => {
      for (let h = startH; h < startH + durationHours; h++) {
        if (!activeVenue.bookedByDate[dateStr].includes(h)) {
          activeVenue.bookedByDate[dateStr].push(h);
        }
      }
    });

    const totalText = $("billTotal").textContent;
    const totalNum = Number(totalText.replace(/[^\d]/g, "")) || activeVenue.price * durationHours;
    const firstHour = Math.min(...frozenHours);
    const slotLabel = `${dateStr === todayStr() ? "Today" : dateStr}, ${formatHour(firstHour)}–${formatHour(firstHour + durationHours)}`;
    const bookingId = "QC-" + String(Date.now()).slice(-4);
    try {
      const pList = JSON.parse(localStorage.getItem("quickcourt_player_bookings_v1") || "[]");
      pList.unshift({ id: bookingId, playerName: "Ahuja Nitesh", location: activeVenue.area, venue: activeVenue.name, slot: slotLabel, date: dateStr, startHour: firstHour, pricePaid: totalNum, status: "Confirmed" });
      localStorage.setItem("quickcourt_player_bookings_v1", JSON.stringify(pList));
      const oList = JSON.parse(localStorage.getItem("quickcourt_owner_bookings_v1") || "[]");
      oList.unshift({ id: bookingId, venue: activeVenue.name, slot: slotLabel, amount: totalNum, status: "Confirmed" });
      localStorage.setItem("quickcourt_owner_bookings_v1", JSON.stringify(oList));
    } catch {}
    clearFreezeState();
    renderSlots();
    updateBill();

    const equipLabel = $("equipmentToggle").checked ? "Included (+₹500)" : "None";
    const qrPayload = `QC|${bookingId}|${activeVenue.name}|${slotLabel}|${totalNum}`;
    $("rcptId").textContent = bookingId;
    $("rcptVenue").textContent = activeVenue.name;
    $("rcptAddress").textContent = activeVenue.address;
    $("rcptSlot").textContent = slotLabel;
    $("rcptEquip").textContent = equipLabel;
    $("rcptMethod").textContent = method;
    $("rcptTotal").textContent = totalText;

    $("ticketId").textContent = bookingId;
    $("ticketVenue").textContent = activeVenue.name;
    $("ticketSlot").textContent = slotLabel;
    $("ticketTotal").textContent = totalText;
    $("ticketCodeText").textContent = qrPayload;

    const qrImg = $("ticketQrImg");
    const qrCanvas = $("ticketQrCanvas");
    qrImg.classList.remove("hidden");
    qrCanvas.classList.add("hidden");
    qrImg.onerror = () => {
      qrImg.classList.add("hidden");
      qrCanvas.classList.remove("hidden");
      drawFallbackQr(qrCanvas, qrPayload);
    };
    qrImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(qrPayload)}`;

    $("viewBooking").classList.add("hidden");
    $("viewTicket").classList.add("hidden");
    $("viewReceipt").classList.remove("hidden");
    showToast(`Payment successful (${method})! Receipt ${bookingId} generated.`);
  }, 900);
});

function drawFallbackQr(canvas, text) {
  const ctx = canvas.getContext("2d");
  const size = 21;
  const cell = Math.floor(canvas.width / size);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#0f172a";
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const finder = (ox, oy) => {
    for (let y = 0; y < 7; y++) {
      for (let x = 0; x < 7; x++) {
        const edge = x === 0 || x === 6 || y === 0 || y === 6 || (x >= 2 && x <= 4 && y >= 2 && y <= 4);
        if (edge) ctx.fillRect((ox + x) * cell, (oy + y) * cell, cell, cell);
      }
    }
  };
  finder(0, 0);
  finder(size - 7, 0);
  finder(0, size - 7);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const inFinder = (x < 8 && y < 8) || (x >= size - 8 && y < 8) || (x < 8 && y >= size - 8);
      if (inFinder) continue;
      hash = Math.imul(hash ^ (x * 31 + y * 17), 16777619);
      if ((hash >>> 0) % 2 === 0) ctx.fillRect(x * cell, y * cell, cell, cell);
    }
  }
}

$("openTicketBtn")?.addEventListener("click", () => {
  $("viewReceipt").classList.add("hidden");
  $("viewTicket").classList.remove("hidden");
});
$("backToReceiptBtn")?.addEventListener("click", () => {
  $("viewTicket").classList.add("hidden");
  $("viewReceipt").classList.remove("hidden");
});
$("closeReceiptBtn")?.addEventListener("click", () => modal.close());
$("closeTicketBtn")?.addEventListener("click", () => modal.close());
$("printTicketBtn")?.addEventListener("click", () => window.print());

function initLocationFilter() {
  const locInput = $("locationSearch");
  const clearBtn = $("clearLocBtn");
  const submitBtn = $("searchSubmitBtn");
  if (!locInput) return;

  const saved = window.QC_LOCATION && window.QC_LOCATION.get();
  if (saved && saved.label && !locInput.value) {
    locInput.value = saved.label;
  }
  syncClearLocBtn();

  window.addEventListener("qc:location-updated", (e) => {
    if (e.detail && e.detail.label && !locInput.value) {
      locInput.value = e.detail.label;
      syncClearLocBtn();
      renderList();
    }
  });

  locInput.addEventListener("input", () => {
    syncClearLocBtn();
    renderList();
  });

  locInput.addEventListener("change", () => {
    const val = locInput.value.trim();
    if (window.QC_LOCATION) {
      window.QC_LOCATION.save({ label: val, city: val.split(",")[0].trim(), asked: true, denied: false });
    }
    syncClearLocBtn();
    renderList();
  });

  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      locInput.value = "";
      if (window.QC_LOCATION) {
        window.QC_LOCATION.save({ label: "", city: "", asked: true, denied: false });
      }
      syncClearLocBtn();
      renderList();
      locInput.focus();
    });
  }

  if (submitBtn) {
    submitBtn.addEventListener("click", renderList);
  }
}

["search", "type", "slot"].forEach((id) => $(id).addEventListener("input", renderList));
initLocationFilter();
renderList();