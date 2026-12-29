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

  function normalizeCity(rawCity) {
    if (!rawCity) return "";
    const c = rawCity.trim();
    if (/mumbai/i.test(c)) return "Mumbai";
    if (/kalyan|dombivli|ulhasnagar/i.test(c)) return "Kalyan";
    if (/thane/i.test(c)) return "Thane";
    if (/pune/i.test(c)) return "Pune";
    if (/chennai/i.test(c)) return "Chennai";
    return c.replace(/\s+(district|suburban|metropolitan region)$/i, "").trim();
  }

  function cityFromCoords(lat, lon) {
    if (lat >= 18.85 && lat <= 19.35 && lon >= 72.75 && lon <= 73.02) return "Mumbai, IN";
    if (lat >= 19.15 && lat <= 19.32 && lon >= 73.03 && lon <= 73.25) return "Kalyan, IN";
    if (lat >= 19.12 && lat <= 19.32 && lon >= 72.93 && lon <= 73.03) return "Thane, IN";
    if (lat >= 18.40 && lat <= 18.68 && lon >= 73.70 && lon <= 74.02) return "Pune, IN";
    if (lat >= 12.85 && lat <= 13.25 && lon >= 80.10 && lon <= 80.35) return "Chennai, IN";
    return "";
  }

  async function reverseGeocode(lat, lon) {
    // 1. Browser-friendly BigDataCloud reverse-geocode
    try {
      const res = await fetch(
        `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&localityLanguage=en`
      );
      if (res.ok) {
        const data = await res.json();
        const city = normalizeCity(data.city || data.locality || data.principalSubdivision || "");
        const cc = (data.countryCode || "IN").toUpperCase();
        if (city) return `${city}, ${cc}`;
      }
    } catch {}

    // 2. Fallback to OpenStreetMap Nominatim
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`,
        { headers: { Accept: "application/json" } }
      );
      if (res.ok) {
        const data = await res.json();
        const addr = data.address || {};
        const city = normalizeCity(addr.city || addr.town || addr.suburb || addr.state_district || addr.county || "");
        const cc = (addr.country_code || "in").toUpperCase();
        if (city) return `${city}, ${cc}`;
      }
    } catch {}

    // 3. Offline coordinate fallback
    return cityFromCoords(lat, lon);
  }

  async function resolveAndSave(lat, lon) {
    const resolved = await reverseGeocode(lat, lon);
    const label = resolved || "Near You";
    const city = resolved ? resolved.split(",")[0].trim() : "";
    saveLocation({ label, city, lat, lon, asked: true, denied: false });
  }

  function askLocationOnce() {
    const existing = getSavedLocation();

    // If coordinates were already captured earlier but resolved to "Near You" or empty, re-resolve automatically
    if (existing && existing.asked) {
      if (!existing.denied && typeof existing.lat === "number" && typeof existing.lon === "number" && (!existing.city || existing.label === "Near You")) {
        resolveAndSave(existing.lat, existing.lon);
      }
      return;
    }

    if (!("geolocation" in navigator)) {
      saveLocation({ label: "", city: "", asked: true, denied: true });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => resolveAndSave(pos.coords.latitude, pos.coords.longitude),
      () => saveLocation({ label: "", city: "", asked: true, denied: true }),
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
