/* ---------- Scroll-driven frames ---------- */
const TOTAL = 79;
const framePath = i => `../assets/cricketframes/ezgif-frame-${String(i + 1).padStart(3, "0")}.jpg`;

const canvas = document.getElementById("frames");
const ctx = canvas.getContext("2d");
const hero = document.querySelector(".hero");
const venuesSection = document.getElementById("venues");
const smooth = !matchMedia("(prefers-reduced-motion: reduce)").matches;

let current = 0, target = 0, drawn = null, done = 0;

const images = Array.from({ length: TOTAL }, (_, i) => {
  const img = new Image();
  img.onload = img.onerror = () => {
    done++;
    document.getElementById("percent").textContent = Math.round(done / TOTAL * 100);
    if (done === TOTAL) document.getElementById("loader").hidden = true;
    drawn = null; // redraw, a closer frame may now be ready
  };
  img.src = framePath(i);
  return img;
});

// Use the closest frame that has loaded, so the screen is never blank
function nearest(i) {
  for (let d = 0; d < TOTAL; d++) {
    for (const img of [images[i - d], images[i + d]]) {
      if (img && img.complete && img.naturalWidth) return img;
    }
  }
}

function draw() {
  const img = nearest(Math.round(current));
  if (!img || img === drawn) return;
  const w = canvas.width, h = canvas.height;
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight); // like object-fit: cover
  const iw = img.naturalWidth * scale, ih = img.naturalHeight * scale;
  // keep the batsman (48% from the left) centred on narrow screens
  const x = Math.min(0, Math.max(w - iw, w / 2 - iw * 0.48));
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
  // Ends when the venue list reaches the top, so frames keep playing as it slides in
  const end = venuesSection.offsetTop;
  const progress = Math.min(1, Math.max(0, scrollY / end));
  target = progress * (TOTAL - 1);
  document.getElementById("bar").style.transform = `scaleX(${progress})`;
}

function tick() {
  current += (target - current) * (smooth ? 0.18 : 1);
  draw();
  requestAnimationFrame(tick);
}

addEventListener("scroll", onScroll, { passive: true });
addEventListener("resize", resize);
resize();
tick();

/* ---------- Venues (sample data: replace with yours) ---------- */
const venues = [
  { name: "Boundary Box Arena", area: "Station Road", type: "Box cricket", price: 900, slots: ["07:00", "18:00", "21:00"] },
  { name: "Cover Drive Nets", area: "College Road", type: "Practice nets", price: 400, slots: ["06:00", "07:00", "17:00"] },
  { name: "Floodlight Sports Turf", area: "Market Yard", type: "Full turf", price: 1500, slots: ["18:00", "19:00", "22:00"] },
  { name: "Yorker Yard", area: "Lake View", type: "Box cricket", price: 800, slots: ["17:00", "20:00"] },
  { name: "Green Crease Ground", area: "Highway Junction", type: "Full turf", price: 1800, slots: ["06:00", "19:00", "21:00"] },
];

const $ = id => document.getElementById(id);
[...new Set(venues.flatMap(v => v.slots))].sort().forEach(s => $("slot").add(new Option(s, s)));

function render() {
  const q = $("search").value.trim().toLowerCase();
  const type = $("type").value, slot = $("slot").value;
  const found = venues.filter(v =>
    `${v.name} ${v.area}`.toLowerCase().includes(q) &&
    (!type || v.type === type) &&
    (!slot || v.slots.includes(slot)));

  $("count").textContent = `${found.length} ${found.length === 1 ? "turf" : "turfs"} found`;
  $("list").innerHTML = found.map(v => `
    <li>
      <div><h3>${v.name}</h3><p>${v.area}, ${v.type}</p>
      <p>${v.slots.length ? "Open today: " + v.slots.join(", ") : "Fully booked today"}</p></div>
      <span class="price">₹${v.price}/hr</span>
      <button class="btn" data-id="${venues.indexOf(v)}" ${v.slots.length ? "" : "disabled"}>Book</button>
    </li>`).join("") || `<li class="empty">No turfs match. Try another area or time.</li>`;
}

let selected;
$("list").addEventListener("click", e => {
  const id = e.target.dataset.id;
  if (id === undefined) return;
  selected = venues[id];
  $("dName").textContent = selected.name;
  $("dInfo").textContent = `${selected.area}, ₹${selected.price} per hour`;
  $("dSlot").replaceChildren(...selected.slots.map(s => new Option(s, s)));
  if (selected.slots.includes($("slot").value)) $("dSlot").value = $("slot").value;
  $("dialog").returnValue = "";
  $("dialog").showModal();
});

$("dialog").addEventListener("close", () => {
  if ($("dialog").returnValue !== "ok") return;
  const time = $("dSlot").value;
  selected.slots = selected.slots.filter(s => s !== time);
  render();
  $("toast").textContent = `Booked ${selected.name} at ${time}`;
  $("toast").classList.add("show");
  setTimeout(() => $("toast").classList.remove("show"), 2500);
});

["search", "type", "slot"].forEach(id => $(id).addEventListener("input", render));
render();
