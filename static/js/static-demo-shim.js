(() => {
  const SITE_DEMO = {"demo_label": "Facilities studio", "demo_preset_only": false, "demo_types": [{"id": "requests", "label": "Requests"}, {"id": "maintenance", "label": "Maintenance"}, {"id": "bookings", "label": "Bookings"}], "demo_items": [{"name": "Boardroom North · AV Setup Request", "provider": "Workplace Concierge · Level 04", "detail": "Dual 4K wall displays, room microphones, and catering credenza staging for client review.", "price": "14 Seats", "meta": "Request FR-101 · North Wing", "badge": "Confirmed", "types": ["requests"]}, {"name": "Design Studio · Pin-Up Wall Reset", "provider": "Workplace Concierge · Level 04", "detail": "Clear magnetic critique boards, replenish markers, and unlock rolling model tables.", "price": "10 Seats", "meta": "Request FR-102 · East Studio", "badge": "Scheduled", "types": ["requests"]}, {"name": "Terrace Lounge · Acoustic Screen Setup", "provider": "Workplace Concierge · Level 04", "detail": "Deploy movable felt partitions ahead of the afternoon all-hands reception.", "price": "16 Seats", "meta": "Request FR-103 · South Terrace", "badge": "Queued", "types": ["requests"]}, {"name": "HVAC Mechanical · Air-Handler Filter Swap", "provider": "Building Engineering · Preventive", "detail": "Replace MERV-13 supply filters and verify static pressure across North Pavilion ducts.", "price": "HVAC", "meta": "Ticket WO-401 · In Progress", "badge": "Maintenance", "types": ["maintenance"]}, {"name": "Focus Pods 1–4 · Dimmer Ballast Check", "provider": "Building Engineering · Electrical", "detail": "Calibrate occupancy-linked task lighting in Pod 3 to eliminate warm-up flicker.", "price": "Lighting", "meta": "Ticket WO-402 · Open", "badge": "Open", "types": ["maintenance"]}, {"name": "Lab Bay · Badge Reader Sync", "provider": "Building Engineering · Security", "detail": "Refresh NFC credential cache on the prototyping bay glass entry door.", "price": "Access", "meta": "Ticket WO-403 · Scheduled", "badge": "Scheduled", "types": ["maintenance"]}, {"name": "Boardroom North · 14:00–15:00 Slot", "provider": "Space Bookings · Floorplan Desk", "detail": "Acoustic glass conference suite with ceiling beamforming mic and 85-inch display.", "price": "1 hr", "meta": "Booking BK-301 · Available", "badge": "Bookable", "types": ["bookings"]}, {"name": "Lab Bay · 15:30–17:00 Slot", "provider": "Space Bookings · Floorplan Desk", "detail": "ESD-safe hardware benches, overhead power drops, and vent hood access.", "price": "1.5 hr", "meta": "Booking BK-302 · Available", "badge": "Bookable", "types": ["bookings"]}, {"name": "Design Studio · Morning Critique", "provider": "Space Bookings · Floorplan Desk", "detail": "Daylit north-facing studio with 12-foot pin-up rails and drafting stools.", "price": "2 hr", "meta": "Booking BK-303 · Confirmed", "badge": "Confirmed", "types": ["bookings"]}]};
  const origFetch = window.fetch ? window.fetch.bind(window) : null;
  if (!origFetch) return;

  function buildDemoPayload(urlString) {
    const parsed = new URL(urlString, window.location.origin);
    const validTypes = new Set(SITE_DEMO.demo_types.map((t) => t.id));
    const kind = (parsed.searchParams.get("type") || SITE_DEMO.demo_types[0].id).toLowerCase();
    if (!validTypes.has(kind)) {
      return { status: 400, body: { error: "Choose one of the available demo categories." } };
    }
    const rawQuery = SITE_DEMO.demo_preset_only
      ? ""
      : (parsed.searchParams.get("query") || "").trim().slice(0, 120);
    let items = SITE_DEMO.demo_items.filter((item) => item.types.includes(kind));
    if (rawQuery && !SITE_DEMO.demo_preset_only) {
      const needle = rawQuery.toLowerCase();
      items = [...items].sort((a, b) => {
        const aHit = Object.values(a).join(" ").toLowerCase().includes(needle) ? 0 : 1;
        const bHit = Object.values(b).join(" ").toLowerCase().includes(needle) ? 0 : 1;
        return aHit - bHit;
      });
      items = items.map((item) => ({ ...item, name: `${rawQuery} · ${item.name}` }));
    }
    return {
      status: 200,
      body: {
        demo: true,
        type: kind,
        query: rawQuery,
        label: SITE_DEMO.demo_label,
        results: items.slice(0, 3),
      },
    };
  }

  window.fetch = function staticDemoFetch(input, init) {
    const urlStr = typeof input === "string" ? input : (input && input.url) || "";
    if (/(^|\/)(api\/demo|api\/search)(\?|$)/.test(urlStr)) {
      const res = buildDemoPayload(urlStr);
      return Promise.resolve(
        new Response(JSON.stringify(res.body), {
          status: res.status,
          headers: { "Content-Type": "application/json" },
        })
      );
    }
    return origFetch(input, init);
  };
})();
