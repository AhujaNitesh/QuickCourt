/* ---------- Scroll-driven pickleball frames ---------- */
const TOTAL = 96;
const framePath = (i) => `../assets/pickleballframes/ezgif-frame-${String(i + 1).padStart(3, "0")}.jpg`;

const canvas = document.getElementById("frames");
const ctx = canvas.getContext("2d", { alpha: false });
const venuesSection = document.getElementById("venues");
const smooth = !matchMedia("(prefers-reduced-motion: reduce)").matches;

let current = 0;
let target = 0;
let drawn = null;
let done = 0;

const images = Array.from({ length: TOTAL }, (_, i) => {
  const img = new Image();
  img.onload = img.onerror = () => {
    done++;
    document.getElementById("percent").textContent = Math.round((done / TOTAL) * 100);
    if (done === TOTAL) document.getElementById("loader").hidden = true;
    drawn = null; // redraw if a closer frame just finished loading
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
  // Ends when the court list reaches the top, so frames keep playing as it slides in
  const end = venuesSection.offsetTop;
  const progress = end > 0 ? Math.min(1, Math.max(0, scrollY / end)) : 0;
  target = progress * (TOTAL - 1);
  document.getElementById("bar").style.transform = `scaleX(${progress})`;
}

function tick() {
  current += (target - current) * (smooth ? 0.18 : 1);
  draw();
  requestAnimationFrame(tick);
}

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

/* ---------- Pickleball courts (sample data: replace with yours) ---------- */
const venues = [
  { name: "Kitchen Line Club", area: "Station Road", type: "Indoor court", price: 800, slots: ["07:00", "18:00", "21:00"] },
  { name: "Dink & Drive Arena", area: "College Road", type: "Covered arena", price: 700, slots: ["06:00", "19:00", "22:00"] },
  { name: "Floodlight Paddle Courts", area: "Market Yard", type: "Outdoor court", price: 600, slots: ["18:00", "20:00", "22:00"] },
  { name: "Smash Rally Hall", area: "Lake View", type: "Indoor court", price: 900, slots: ["17:00", "20:00"] },
  { name: "CourtSide Pickleball", area: "Highway Junction", type: "Covered arena", price: 750, slots: ["06:00", "19:00", "21:00"] }
];

const $ = (id) => document.getElementById(id);
[...new Set(venues.flatMap((v) => v.slots))].sort().forEach((s) => $("slot").add(new Option(s, s)));

function render() {
  const q = $("search").value.trim().toLowerCase();
  const type = $("type").value;
  const slot = $("slot").value;
  const found = venues.filter(
    (v) =>
      `${v.name} ${v.area}`.toLowerCase().includes(q) &&
      (!type || v.type === type) &&
      (!slot || v.slots.includes(slot))
  );

  $("count").textContent = `${found.length} ${found.length === 1 ? "court" : "courts"} found`;
  $("list").innerHTML =
    found
      .map(
        (v) => `
    <li>
      <div><h3>${v.name}</h3><p>${v.area}, ${v.type}</p>
      <p>${v.slots.length ? "Open today: " + v.slots.join(", ") : "Fully booked today"}</p></div>
      <span class="price">₹${v.price}/hr</span>
      <button class="btn" data-id="${venues.indexOf(v)}" ${v.slots.length ? "" : "disabled"}>Book</button>
    </li>`
      )
      .join("") || `<li class="empty">No courts match. Try another area or time.</li>`;
}

let selected;
$("list").addEventListener("click", (e) => {
  const id = e.target.dataset.id;
  if (id === undefined) return;
  selected = venues[id];
  $("dName").textContent = selected.name;
  $("dInfo").textContent = `${selected.area}, ₹${selected.price} per hour`;
  $("dSlot").replaceChildren(...selected.slots.map((s) => new Option(s, s)));
  if (selected.slots.includes($("slot").value)) $("dSlot").value = $("slot").value;
  $("dialog").returnValue = "";
  $("dialog").showModal();
});

$("dialog").addEventListener("close", () => {
  if ($("dialog").returnValue !== "ok") return;
  const time = $("dSlot").value;
  selected.slots = selected.slots.filter((s) => s !== time);
  render();
  $("toast").textContent = `Booked ${selected.name} at ${time}`;
  $("toast").classList.add("show");
  setTimeout(() => $("toast").classList.remove("show"), 2500);
});

["search", "type", "slot"].forEach((id) => $(id).addEventListener("input", render));
render();
