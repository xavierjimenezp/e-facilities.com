/* e-facilities.com — Interactive Floorplan Space Booker & Work-Order Tracker */
(function () {
  "use strict";

  const ZONES = {
    boardroom: {
      id: "boardroom",
      code: "ZONE 4A",
      name: "Boardroom North",
      capacity: "14 Seats",
      area: "640 sq ft",
      status: "Available",
      summary: "Acoustic glass executive boardroom with north daylight and integrated video conferencing.",
      equipment: ["85\" 4K Display", "Ceiling Beam Mic", "Acoustic Glass", "Credenza Bar"],
      slotNote: "Next open demo slot: Today 14:00–15:00",
    },
    pods: {
      id: "pods",
      code: "ZONE 4B",
      name: "Focus Pods 1–4",
      capacity: "4 Booths",
      area: "310 sq ft",
      status: "Occupied",
      summary: "Four sound-isolated solo call booths with motion-activated ventilation and task lighting.",
      equipment: ["Acoustic Felt Lining", "USB-C Power", "Ventilation Fan", "Occupancy Sensor"],
      slotNote: "Currently booked until 14:30 — click Release Slot to free a booth.",
    },
    hvac: {
      id: "hvac",
      code: "ZONE 4M",
      name: "HVAC Mechanical",
      capacity: "Staff Only",
      area: "280 sq ft",
      status: "Maintenance",
      summary: "North Pavilion air-handling unit and BMS telemetry closet undergoing scheduled MERV-13 swap.",
      equipment: ["AHU-04 Supply", "MERV-13 Bank", "BMS Panel", "Static Pressure Meter"],
      slotNote: "Engineering inspection active (WO-401). Clear inspection when complete.",
    },
    design: {
      id: "design",
      code: "ZONE 4C",
      name: "Design Studio",
      capacity: "10 Seats",
      area: "590 sq ft",
      status: "Available",
      summary: "Open critique studio equipped with floor-to-ceiling magnetic pin-up rails and mobile tables.",
      equipment: ["12ft Pin-Up Wall", "Rolling Tables", "Color-Balanced LEDs", "Plotter Access"],
      slotNote: "Ready for 1-hour critique or workshop reservation.",
    },
    lab: {
      id: "lab",
      code: "ZONE 4D",
      name: "Lab Bay",
      capacity: "8 Benches",
      area: "480 sq ft",
      status: "Available",
      summary: "Hardware prototyping bay with ESD-safe matting, overhead power reels, and badge-gated entry.",
      equipment: ["ESD Workbenches", "Overhead 20A Reels", "Fume Extractor", "NFC Badge Lock"],
      slotNote: "Open for 1-hour bench reservation.",
    },
    terrace: {
      id: "terrace",
      code: "ZONE 4E",
      name: "Terrace Lounge",
      capacity: "16 Seats",
      area: "540 sq ft",
      status: "Occupied",
      summary: "Hospitality lounge opening to the south courtyard with acoustic dividers and espresso station.",
      equipment: ["Courtyard Access", "Espresso Counter", "Felt Partitions", "Ambient Audio"],
      slotNote: "Currently hosting a team reception — click Release Slot to clear.",
    },
  };

  let workOrders = [
    {
      id: "WO-401",
      zone: "HVAC Mechanical",
      category: "HVAC",
      priority: "High",
      summary: "Replace MERV-13 air-handler filters & log static pressure",
      assignee: "M. Ortiz · Engineering",
      status: "In Progress",
    },
    {
      id: "WO-402",
      zone: "Focus Pods 1–4",
      category: "Lighting",
      priority: "Normal",
      summary: "Calibrate Pod 3 occupancy dimmer ballast",
      assignee: "R. Patel · Electrical",
      status: "Open",
    },
    {
      id: "WO-403",
      zone: "Lab Bay",
      category: "Access",
      priority: "High",
      summary: "Sync NFC badge reader cache on prototyping entry",
      assignee: "D. Cho · Security Ops",
      status: "Open",
    },
    {
      id: "WO-404",
      zone: "Terrace Lounge",
      category: "Plumbing",
      priority: "Normal",
      summary: "Inspect under-counter espresso line filter cartridge",
      assignee: "S. Novak · Facilities",
      status: "Open",
    },
    {
      id: "WO-399",
      zone: "Boardroom North",
      category: "Lighting",
      priority: "Normal",
      summary: "Verify blind-motor preset for afternoon glare reduction",
      assignee: "R. Patel · Electrical",
      status: "Resolved",
    },
  ];

  let selectedZoneId = "boardroom";
  let activeWoCategory = "All";
  let nextWoNumber = 405;

  const elInspector = document.getElementById("zone-inspector");
  const elWoList = document.getElementById("wo-list");
  const elWoBadge = document.getElementById("wo-open-badge");
  const elOccPct = document.getElementById("studio-occupancy-pct");

  function showToast(msg) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("is-visible");
    window.clearTimeout(showToast._t);
    showToast._t = window.setTimeout(() => toast.classList.remove("is-visible"), 2500);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function updateFloorplanVisuals() {
    const list = Object.values(ZONES);
    const avail = list.filter((z) => z.status === "Available").length;
    const occ = list.filter((z) => z.status === "Occupied").length;
    const maint = list.filter((z) => z.status === "Maintenance").length;
    const occPct = Math.round((occ / list.length) * 100);

    const setTxt = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = String(val);
    };

    setTxt("leg-avail", avail);
    setTxt("leg-occ", occ);
    setTxt("leg-maint", maint);
    setTxt("hero-avail-count", avail);
    setTxt("hero-occ-count", occ);
    setTxt("hero-maint-count", maint);
    if (elOccPct) elOccPct.textContent = `${occPct}%`;

    document.querySelectorAll(".fp-zone").forEach((node) => {
      const id = node.dataset.zoneId;
      const z = ZONES[id];
      if (!z) return;
      node.classList.toggle("is-selected", id === selectedZoneId);
      node.classList.toggle("status-occupied", z.status === "Occupied");
      node.classList.toggle("status-maintenance", z.status === "Maintenance");
      const statusText = node.querySelector(`[data-zone-status="${id}"]`);
      if (statusText) statusText.textContent = z.status.toUpperCase();
    });
  }

  function renderInspector() {
    if (!elInspector) return;
    const z = ZONES[selectedZoneId];
    if (!z) return;

    const statusSlug = z.status.toLowerCase();
    let btnLabel = "Reserve 1h Demo Slot";
    let btnClass = "btn btn--teal btn--full";
    if (z.status === "Occupied") {
      btnLabel = "Release Slot";
      btnClass = "btn btn--terra btn--full";
    } else if (z.status === "Maintenance") {
      btnLabel = "Mark Maintenance Clear";
      btnClass = "btn btn--outline-teal btn--full";
    }

    elInspector.innerHTML = `
      <div class="insp-top">
        <span class="insp-code">${escapeHtml(z.code)}</span>
        <span class="status-pill status-pill--${statusSlug}">${escapeHtml(z.status)}</span>
      </div>
      <h3>${escapeHtml(z.name)}</h3>
      <p class="insp-summary">${escapeHtml(z.summary)}</p>
      <div class="insp-specs">
        <div class="spec-box">
          <span>Capacity</span>
          <strong>${escapeHtml(z.capacity)}</strong>
        </div>
        <div class="spec-box">
          <span>Floor Area</span>
          <strong>${escapeHtml(z.area)}</strong>
        </div>
      </div>
      <p class="insp-tags-label">AV &amp; Space Equipment</p>
      <div class="equip-tags">
        ${z.equipment.map((eq) => `<span class="equip-tag">${escapeHtml(eq)}</span>`).join("")}
      </div>
      <button class="${btnClass}" type="button" id="btn-toggle-zone">${btnLabel}</button>
      <p class="insp-slot-note">${escapeHtml(z.slotNote)}</p>
    `;

    const toggleBtn = document.getElementById("btn-toggle-zone");
    if (toggleBtn) {
      toggleBtn.addEventListener("click", () => {
        if (z.status === "Available") {
          z.status = "Occupied";
          z.slotNote = "Reserved for a 1-hour demo slot — click Release Slot to free it.";
          showToast(`Reserved ${z.name} for 1 hour.`);
        } else if (z.status === "Occupied") {
          z.status = "Available";
          z.slotNote = "Slot released — zone is now open for reservation.";
          showToast(`Released booking for ${z.name}.`);
        } else {
          z.status = "Available";
          z.slotNote = "Maintenance inspection cleared — zone marked Available.";
          showToast(`Marked ${z.name} maintenance complete.`);
        }
        updateFloorplanVisuals();
        renderInspector();
      });
    }
  }

  function renderWorkOrders() {
    if (!elWoList) return;
    const activeCount = workOrders.filter((w) => w.status !== "Resolved").length;
    if (elWoBadge) elWoBadge.textContent = String(activeCount);

    const visible = workOrders.filter((w) =>
      activeWoCategory === "All" ? true : w.category === activeWoCategory
    );

    if (visible.length === 0) {
      elWoList.innerHTML = `<p class="map-tip">No work orders in the ${escapeHtml(activeWoCategory)} category.</p>`;
      return;
    }

    elWoList.innerHTML = visible
      .map((wo) => {
        const cls =
          wo.status === "Resolved"
            ? "is-resolved"
            : wo.status === "In Progress"
              ? "is-progress"
              : "";
        let nextLabel = "Start Work";
        if (wo.status === "In Progress") nextLabel = "Mark Resolved";
        else if (wo.status === "Resolved") nextLabel = "Reopen";

        return `
          <article class="wo-card ${cls}">
            <div class="wo-main">
              <div class="wo-meta-row">
                <span class="wo-id">${escapeHtml(wo.id)}</span>
                <span class="wo-cat">${escapeHtml(wo.category)}</span>
                ${wo.priority === "High" ? '<span class="wo-prio-high">HIGH</span>' : ""}
              </div>
              <h4>${escapeHtml(wo.summary)}</h4>
              <p>${escapeHtml(wo.zone)} · ${escapeHtml(wo.assignee)}</p>
            </div>
            <div class="wo-actions">
              <span class="wo-state-badge">${escapeHtml(wo.status)}</span>
              <button class="wo-step-btn" type="button" data-wo-advance="${escapeHtml(wo.id)}">${nextLabel}</button>
            </div>
          </article>
        `;
      })
      .join("");

    elWoList.querySelectorAll("[data-wo-advance]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.woAdvance;
        const item = workOrders.find((w) => w.id === id);
        if (!item) return;
        if (item.status === "Open") item.status = "In Progress";
        else if (item.status === "In Progress") item.status = "Resolved";
        else item.status = "Open";
        renderWorkOrders();
        showToast(`${item.id} updated to ${item.status}.`);
      });
    });
  }

  // Floorplan zone selection
  document.querySelectorAll(".fp-zone").forEach((node) => {
    const pick = () => {
      selectedZoneId = node.dataset.zoneId;
      updateFloorplanVisuals();
      renderInspector();
    };
    node.addEventListener("click", pick);
    node.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        pick();
      }
    });
  });

  // Studio tab switching
  document.querySelectorAll(".studio-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      const target = tab.dataset.tab;
      document.querySelectorAll(".studio-tab").forEach((t) => {
        const active = t.dataset.tab === target;
        t.classList.toggle("is-active", active);
        t.setAttribute("aria-selected", active ? "true" : "false");
      });
      const fpPanel = document.getElementById("panel-floorplan");
      const woPanel = document.getElementById("panel-workorders");
      if (fpPanel) fpPanel.hidden = target !== "floorplan";
      if (woPanel) woPanel.hidden = target !== "workorders";
    });
  });

  // Work-order category filter
  document.querySelectorAll(".wo-filter").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeWoCategory = btn.dataset.woCat;
      document.querySelectorAll(".wo-filter").forEach((b) => {
        b.classList.toggle("is-active", b.dataset.woCat === activeWoCategory);
      });
      renderWorkOrders();
    });
  });

  // Work-order creation form
  const woForm = document.getElementById("wo-create-form");
  if (woForm) {
    woForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const zoneEl = document.getElementById("wo-zone");
      const catEl = document.getElementById("wo-category");
      const prioEl = document.getElementById("wo-priority");
      const sumEl = document.getElementById("wo-summary");
      const summary = sumEl ? sumEl.value.trim() : "";
      if (!summary) return;

      const id = `WO-${nextWoNumber++}`;
      workOrders.unshift({
        id,
        zone: zoneEl.value,
        category: catEl.value,
        priority: prioEl.value,
        summary,
        assignee: "On-Duty Desk · Dispatch",
        status: "Open",
      });
      sumEl.value = "";
      activeWoCategory = "All";
      document.querySelectorAll(".wo-filter").forEach((b) => {
        b.classList.toggle("is-active", b.dataset.woCat === "All");
      });
      renderWorkOrders();
      showToast(`Logged simulated ticket ${id} for ${zoneEl.value}.`);
    });
  }

  // Mobile nav
  const menuBtn = document.querySelector(".arch-menu-btn");
  const archNav = document.getElementById("arch-nav");
  if (menuBtn && archNav) {
    menuBtn.addEventListener("click", () => {
      const open = archNav.classList.toggle("is-open");
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  if (elInspector) {
    updateFloorplanVisuals();
    renderInspector();
    renderWorkOrders();
  }
})();
