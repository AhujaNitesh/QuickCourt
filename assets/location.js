(() => {
  "use strict";

  const LOC_KEY = "qc_user_location_v1";

  function getSavedLocation() {
    try {
      const raw = localStorage.getItem(LOC_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function saveLocation(loc) {
    try {
      localStorage.setItem(LOC_KEY, JSON.stringify(loc));
    } catch {}
    window.dispatchEvent(new CustomEvent("qc:location-updated", { detail: loc }));
  }

  async function reverseGeocode(lat, lon) {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`,
        { headers: { Accept: "application/json" } }
      );
      if (!res.ok) return null;
      const data = await res.json();
      const addr = data.address || {};
      const city = addr.city || addr.town || addr.suburb || addr.state_district || addr.county || "";
      const cc = (addr.country_code || "in").toUpperCase();
      return city ? `${city}, ${cc}` : "";
    } catch {
      return null;
    }
  }

  function askLocationOnce() {
    const existing = getSavedLocation();
    if (existing && existing.asked) return;

    if (!("geolocation" in navigator)) {
      saveLocation({ label: "", city: "", asked: true, denied: true });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        const resolved = await reverseGeocode(lat, lon);
        const label = resolved || "Near You";
        const city = resolved ? resolved.split(",")[0].trim() : "";
        saveLocation({ label, city, lat, lon, asked: true, denied: false });
      },
      () => {
        saveLocation({ label: "", city: "", asked: true, denied: true });
      },
      { timeout: 8000, maximumAge: 600000 }
    );
  }

  window.QC_LOCATION = {
    get: getSavedLocation,
    save: saveLocation,
    askOnce: askLocationOnce
  };

  askLocationOnce();
})();
