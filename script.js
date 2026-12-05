"use strict";

(() => {

  const $ = (id) => document.getElementById(id);

  const fields = [
    "fullName",
    "age",
    "dob",
    "bloodGroup",
    "allergies",
    "notes",
    "contact1",
    "relation1",
    "phone1",
    "contact2",
    "relation2",
    "phone2"
  ];

  const sampleProfile = {
    fullName: "Alex Morgan",
    age: "29",
    dob: "1997-05-14",
    bloodGroup: "O+",
    allergies: "Penicillin, Peanuts",
    notes: "Carries rescue inhaler in right pocket. Mild seasonal allergies.",
    contact1: "Jordan Morgan",
    relation1: "Spouse",
    phone1: "+1 555 014 2890",
    contact2: "Dr. Priya Nair",
    relation2: "Primary Doctor",
    phone2: "+1 555 019 4412",
    organDonor: true,
    photo: ""
  };

  const storageKey = "medicard.studio.v3";
  const legacyStorageKey = "medicard.emergency.card.v2";

  const cardTheme = {
    bg: "#ffffff",
    bgTint: "#fff0f0",
    border: "#efb9bc",
    accent: "#c91520",
    accentSoft: "#fff0f0",
    ink: "#182331",
    muted: "#6e7a8c",
    surface: "#f7f8fa",
    surfaceBorder: "#edf0f3",
    line: "#e8eaf0"
  };

  let store = {
    activeProfileId: "default",
    profiles: [createEmptyProfile("default", "My Card")],
    settings: {
      printMode: "sheet",
      side: "front"
    }
  };

  let currentTab = "all";
  const tabOrder = ["identity", "medical", "contacts"];
  let pendingConfirmAction = null;
  let pendingPromptAction = null;
  let saveStatusTimer = null;
  let toastTimer = null;
  let flipTimer = null;
  let isFlipping = false;
  let pointerMoved = false;

  // PROFILE HELPERS

  function createEmptyProfile(id, label) {
    const profile = {
      id,
      label,
      organDonor: false,
      photo: ""
    };
    fields.forEach((field) => {
      profile[field] = "";
    });
    return profile;
  }

  function getActiveProfile() {
    let found = store.profiles.find((p) => p.id === store.activeProfileId);
    if (!found) {
      found = store.profiles[0] || createEmptyProfile("default", "My Card");
      store.activeProfileId = found.id;
    }
    return found;
  }

  // GENERAL HELPERS

  function setText(id, value, fallback) {
    const node = $(id);
    if (node) {
      node.textContent = value || fallback;
    }
  }

  function trackEvent(name, props) {
    if (typeof window.va === "function") {
      window.va("event", props ? { name, data: props } : { name });
    }
  }

  function hasAnyProfileData(profile) {
    return fields.some((id) => (profile[id] || "").trim().length > 0) ||
      profile.organDonor ||
      Boolean(profile.photo);
  }

  function setSaveStatus(text, stateClass) {
    const statusNode = $("saveStatus");
    const textNode = $("saveStatusText");
    if (!statusNode || !textNode) return;

    statusNode.classList.remove("is-saving", "is-warning");
    if (stateClass) {
      statusNode.classList.add(stateClass);
    }
    textNode.textContent = text;
  }

  function showToast(message) {
    const toast = $("actionToast");
    if (!toast) return;

    toast.textContent = message;
    toast.hidden = false;

    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.hidden = true;
    }, 3500);
  }

  function setMaxDobToday() {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, "0");
    const dd = String(today.getDate()).padStart(2, "0");
    $("dob").max = `${yyyy}-${mm}-${dd}`;
  }

  function calculateAgeFromDob(dobString) {
    if (!dobString) return "";
    const parts = dobString.split("-").map(Number);
    if (parts.length !== 3) return "";

    const birth = new Date(parts[0], parts[1] - 1, parts[2]);
    const today = new Date();
    if (Number.isNaN(birth.getTime()) || birth > today) return "";

    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age -= 1;
    }
    return age >= 0 && age <= 130 ? String(age) : "";
  }

  // VALIDATION & COUNTERS

  function updateCounter(inputId, counterId, rowId, max) {
    const length = $(inputId).value.length;
    const counter = $(counterId);
    const row = $(rowId);

    if (counter) {
      counter.textContent = `${length} / ${max}`;
    }
    if (row) {
      row.classList.toggle("is-near", length >= Math.floor(max * 0.85) && length < max);
      row.classList.toggle("is-full", length >= max);
    }
  }

  function validateAgeField() {
    const raw = $("age").value.trim();
    const fieldWrap = $("ageField");
    const errorNode = $("ageError");
    if (!fieldWrap || !errorNode) return "";

    if (!raw) {
      fieldWrap.classList.remove("has-error");
      errorNode.textContent = "";
      return "";
    }

    if (!/^\d+$/.test(raw)) {
      fieldWrap.classList.add("has-error");
      errorNode.textContent = "Enter a whole number.";
      return "";
    }

    const ageNum = Number(raw);
    if (ageNum < 0 || ageNum > 130) {
      fieldWrap.classList.add("has-error");
      errorNode.textContent = "Age must be 0 to 130.";
      return "";
    }

    fieldWrap.classList.remove("has-error");
    errorNode.textContent = "";
    return `${ageNum} ${ageNum === 1 ? "YR" : "YRS"}`;
  }

  function validatePhoneField(inputId, fieldId, errorId) {
    const value = $(inputId).value.trim();
    const fieldWrap = $(fieldId);
    const errorNode = $(errorId);
    if (!fieldWrap || !errorNode) return false;

    if (!value) {
      fieldWrap.classList.remove("has-error");
      errorNode.textContent = "";
      return false;
    }

    const validChars = /^[+\d\s().\-xX*#]+$/.test(value);
    const digitCount = (value.match(/\d/g) || []).length;

    if (!validChars) {
      fieldWrap.classList.add("has-error");
      errorNode.textContent = "Use digits, +, spaces, dashes, or parentheses.";
      return false;
    }

    if (digitCount < 3) {
      fieldWrap.classList.add("has-error");
      errorNode.textContent = "Enter at least 3 digits.";
      return false;
    }

    fieldWrap.classList.remove("has-error");
    errorNode.textContent = "";
    return true;
  }

  function updatePhoneLink(linkId, rawValue, fallback) {
    const link = $(linkId);
    if (!link) return;

    const trimmed = rawValue.trim();

    if (!trimmed) {
      link.textContent = fallback;
      link.removeAttribute("href");
      link.setAttribute("tabindex", "-1");
      link.classList.add("is-placeholder");
      return;
    }

    link.textContent = trimmed;
    link.classList.remove("is-placeholder");

    const dialable = trimmed.replace(/[^+\d]/g, "");
    if (/\d{3,}/.test(dialable)) {
      link.setAttribute("href", `tel:${dialable}`);
      link.removeAttribute("tabindex");
    } else {
      link.removeAttribute("href");
      link.setAttribute("tabindex", "-1");
    }
  }

  // BLOOD GROUP

  function syncBloodPills(selected) {
    $("bloodGroup").value = selected || "";
    document.querySelectorAll("#bloodPills .pill-btn").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.blood === selected));
    });
  }

  // PHOTO PREVIEW

  function syncPhotoPreview(photoDataUrl) {
    const thumb = $("photoThumbPreview");
    const removeBtn = $("removePhotoBtn");
    const cardSlot = $("cardAvatarSlot");
    const cardImg = $("cardAvatarImg");
    const largeCross = $("cardLargeCross");

    if (photoDataUrl && photoDataUrl.startsWith("data:image/")) {
      const thumbImg = document.createElement("img");
      thumbImg.src = photoDataUrl;
      thumbImg.alt = "Uploaded cardholder photo";
      thumb.replaceChildren(thumbImg);
      removeBtn.hidden = false;
      cardImg.src = photoDataUrl;
      cardSlot.hidden = false;
      largeCross.hidden = true;
    } else {
      thumb.innerHTML = `<span aria-hidden="true">👤</span>`;
      removeBtn.hidden = true;
      cardImg.removeAttribute("src");
      cardSlot.hidden = true;
      largeCross.hidden = false;
    }
  }

  // READINESS SCORE

  function updateReadiness(profile, validAge, validPhone1) {
    const checks = [
      Boolean(profile.fullName.trim()),
      Boolean(validAge),
      Boolean(profile.bloodGroup),
      Boolean(profile.allergies.trim() || profile.notes.trim()),
      Boolean(profile.contact1.trim() && validPhone1)
    ];

    const completed = checks.filter(Boolean).length;
    const pct = Math.round((completed / checks.length) * 100);

    const ring = $("readinessRing");
    ring.style.setProperty("--pct", String(pct));
    ring.classList.toggle("is-ready", pct === 100);
    $("readinessPct").textContent = `${pct}%`;

    let label = "Needs details";
    if (pct === 100) label = "Emergency Ready";
    else if (pct >= 60) label = "Almost Ready";
    else if (pct > 0) label = "In Progress";
    $("readinessLabel").textContent = label;
  }

  // UPDATE CARD & PROFILE DATA

  function updateCard() {
    const profile = getActiveProfile();

    fields.forEach((id) => {
      profile[id] = $(id).value;
    });
    profile.organDonor = $("organDonor").checked;

    const fullName = profile.fullName.trim().toUpperCase();
    const formattedAge = validateAgeField();
    const bloodGroup = profile.bloodGroup;
    const allergies = profile.allergies.trim();
    const notes = profile.notes.trim();

    setText("cardName", fullName, "YOUR NAME");
    setText("cardAge", formattedAge, "--");
    setText("cardBlood", bloodGroup, "--");
    setText("cardAllergies", allergies, "None specified");
    setText("cardNotes", notes, "None specified");

    $("cardDonorBadge").hidden = !profile.organDonor;
    $("cardFlagsLine").textContent = profile.organDonor
      ? "ORGAN DONOR • KEEP THIS CARD WITH YOU"
      : "KEEP THIS CARD WITH YOU";

    $("bloodBox").classList.toggle("is-long", bloodGroup.length > 3);
    $("allergiesBox").classList.toggle("is-dense", allergies.length > 38);
    $("notesBox").classList.toggle("is-dense", notes.length > 78);

    setText("cardContact1", profile.contact1.trim().toUpperCase(), "CONTACT ONE");
    setText("cardRelation1", profile.relation1.trim(), "Relationship");
    updatePhoneLink("cardPhone1", profile.phone1, "Phone number");

    setText("cardContact2", profile.contact2.trim().toUpperCase(), "CONTACT TWO");
    setText("cardRelation2", profile.relation2.trim(), "Relationship");
    updatePhoneLink("cardPhone2", profile.phone2, "Phone number");

    updateCounter("allergies", "allergiesCounter", "allergiesCounterRow", 70);
    updateCounter("notes", "counter", "notesCounterRow", 150);

    const validPhone1 = validatePhoneField("phone1", "phone1Field", "phone1Error");
    validatePhoneField("phone2", "phone2Field", "phone2Error");

    updateReadiness(profile, formattedAge, validPhone1);
  }

  function populateFormFromProfile() {
    const profile = getActiveProfile();

    fields.forEach((id) => {
      const el = $(id);
      const val = typeof profile[id] === "string" ? profile[id] : "";
      const maxLength = el.maxLength > 0 ? el.maxLength : 1000;
      el.value = val.slice(0, maxLength);
    });

    $("organDonor").checked = Boolean(profile.organDonor);
    syncBloodPills(profile.bloodGroup || "");
    syncPhotoPreview(profile.photo || "");
    updateCard();
  }

  function renderProfileSelect() {
    const select = $("profileSelect");
    select.innerHTML = "";
    store.profiles.forEach((profile) => {
      const option = document.createElement("option");
      option.value = profile.id;
      option.textContent = profile.label;
      option.selected = profile.id === store.activeProfileId;
      select.appendChild(option);
    });
    $("deleteProfileBtn").disabled = store.profiles.length <= 1;
  }

  // STORAGE

  function saveStore() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(store));
      setSaveStatus("SAVING...", "is-saving");
      clearTimeout(saveStatusTimer);
      saveStatusTimer = setTimeout(() => {
        setSaveStatus("SAVED ON THIS DEVICE", "");
      }, 320);
    } catch (error) {
      setSaveStatus("STORAGE FULL / BLOCKED", "is-warning");
      console.warn("Unable to save Medicard data.", error);
    }
  }

  function loadStore() {
    try {
      const rawV3 = localStorage.getItem(storageKey);
      if (rawV3) {
        const parsed = JSON.parse(rawV3);
        if (parsed && Array.isArray(parsed.profiles) && parsed.profiles.length) {
          store.activeProfileId = parsed.activeProfileId || parsed.profiles[0].id;
          store.profiles = parsed.profiles.map((p, idx) => {
            const base = createEmptyProfile(
              typeof p.id === "string" ? p.id : `p_${idx}`,
              typeof p.label === "string" && p.label.trim() ? p.label.trim() : `Card ${idx + 1}`
            );
            fields.forEach((f) => {
              if (typeof p[f] === "string") base[f] = p[f];
            });
            base.organDonor = Boolean(p.organDonor);
            base.photo = typeof p.photo === "string" ? p.photo : "";
            return base;
          });
          if (parsed.settings && typeof parsed.settings === "object") {
            store.settings = {
              printMode: parsed.settings.printMode === "card" ? "card" : "sheet",
              side: parsed.settings.side === "back" ? "back" : "front"
            };
          }
          return;
        }
      }

      // Migrate legacy v2 data if present
      const rawV2 = localStorage.getItem(legacyStorageKey);
      if (rawV2) {
        const parsedV2 = JSON.parse(rawV2);
        if (parsedV2 && typeof parsedV2 === "object") {
          const sourceFields = parsedV2.fields && typeof parsedV2.fields === "object"
            ? parsedV2.fields
            : parsedV2;
          const profile = store.profiles[0];
          fields.forEach((f) => {
            if (typeof sourceFields[f] === "string") profile[f] = sourceFields[f];
          });
          store.settings.side = parsedV2.side === "back" ? "back" : "front";
        }
      }
    } catch (error) {
      setSaveStatus("UNABLE TO READ SAVED DATA", "is-warning");
      console.warn("Unable to load Medicard data.", error);
    }
  }

  // PRINT MODE & CARD FLIP

  function applyPrintMode(mode, shouldSave = true) {
    const valid = mode === "card" ? "card" : "sheet";
    store.settings.printMode = valid;
    document.body.dataset.printMode = valid;
    $("printModeSelect").value = valid;

    $("printPageStyle").textContent = valid === "card"
      ? "@page { size: 85.6mm 54mm; margin: 0; }"
      : "@page { size: auto; margin: 12mm; }";

    if (shouldSave) saveStore();
  }

  function showSide(side, shouldSave = false) {
    const isBack = side === "back";
    const nextSide = isBack ? "back" : "front";
    const changed = nextSide !== store.settings.side;
    store.settings.side = nextSide;

    const card3d = $("card3d");
    card3d.classList.remove("is-tilting");
    card3d.style.transform = "";
    card3d.style.setProperty("--glare-opacity", "0");

    if (changed) {
      isFlipping = true;
      clearTimeout(flipTimer);
      flipTimer = setTimeout(() => {
        isFlipping = false;
      }, 650);
    }

    card3d.classList.toggle("flipped", isBack);
    card3d.setAttribute(
      "aria-label",
      `Emergency ID card preview. Showing ${nextSide} side. Press Enter or click to flip.`
    );

    $("frontFace").setAttribute("aria-hidden", String(isBack));
    $("backFace").setAttribute("aria-hidden", String(!isBack));

    $("frontBtn").classList.toggle("active", !isBack);
    $("backBtn").classList.toggle("active", isBack);
    $("frontBtn").setAttribute("aria-pressed", String(!isBack));
    $("backBtn").setAttribute("aria-pressed", String(isBack));

    setText("liveTagText", isBack ? "BACK SIDE" : "FRONT SIDE");

    if (shouldSave) saveStore();
  }

  function flipCard() {
    showSide(store.settings.side === "back" ? "front" : "back", true);
  }

  // STEP TABS

  function setActiveTab(tab) {
    currentTab = tab;

    document.querySelectorAll(".step-tab").forEach((btn) => {
      const isSelected = btn.dataset.tab === tab;
      btn.classList.toggle("active", isSelected);
      btn.setAttribute("aria-selected", String(isSelected));
    });

    document.querySelectorAll(".form-panel").forEach((panel) => {
      panel.hidden = tab !== "all" && panel.dataset.section !== tab;
    });

    const footerNav = $("stepFooterNav");
    if (tab === "all") {
      footerNav.hidden = true;
    } else {
      footerNav.hidden = false;
      const idx = tabOrder.indexOf(tab);
      $("prevStepBtn").disabled = idx <= 0;
      $("nextStepBtn").textContent = idx >= tabOrder.length - 1 ? "View All Sections ✓" : "Next Step →";
    }

    if (tab === "contacts") {
      showSide("back", false);
    } else if (tab === "identity" || tab === "medical") {
      showSide("front", false);
    }
  }

  // CONFIRMATION POPUP MODAL & INLINE PROMPT BAR

  function openConfirm(title, message, confirmLabel, onConfirm) {
    closePrompt();
    $("confirmModalTitle").textContent = title;
    $("confirmModalDesc").textContent = message;
    $("confirmActionBtn").textContent = confirmLabel;
    pendingConfirmAction = onConfirm;
    $("confirmModal").hidden = false;
    $("confirmActionBtn").focus();
  }

  function closeConfirm() {
    $("confirmModal").hidden = true;
    pendingConfirmAction = null;
  }

  function openPrompt(title, initialValue, onSave) {
    closeConfirm();
    $("promptTitle").textContent = title;
    $("promptInput").value = initialValue || "";
    pendingPromptAction = onSave;
    $("promptBar").hidden = false;
    $("promptInput").focus();
    $("promptInput").select();
  }

  function closePrompt() {
    $("promptBar").hidden = true;
    pendingPromptAction = null;
  }

  // PHOTO PROCESSING (RESIZED TO FIT LOCAL STORAGE)

  function handlePhotoFile(file) {
    if (!file || !file.type.startsWith("image/")) {
      showToast("Please select a valid image file.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 240;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");

        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;

        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        const compressed = canvas.toDataURL("image/jpeg", 0.82);

        const profile = getActiveProfile();
        profile.photo = compressed;
        syncPhotoPreview(compressed);
        saveStore();
        showToast("Photo added to your card.");
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  // PURE-JS CANVAS -> PDF GENERATOR (DOWNLOADS REAL .PDF FILE OFFLINE)

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
    const words = text.split(/\s+/);
    let line = "";
    let linesDrawn = 0;

    for (let i = 0; i < words.length; i += 1) {
      const testLine = line ? `${line} ${words[i]}` : words[i];
      if (ctx.measureText(testLine).width > maxWidth && line) {
        if (linesDrawn + 1 >= maxLines) {
          ctx.fillText(`${line}...`, x, y + linesDrawn * lineHeight);
          return;
        }
        ctx.fillText(line, x, y + linesDrawn * lineHeight);
        line = words[i];
        linesDrawn += 1;
      } else {
        line = testLine;
      }
    }
    if (line) {
      ctx.fillText(line, x, y + linesDrawn * lineHeight);
    }
  }

  function renderFrontCanvas(profile, theme, avatarImage) {
    const w = 1284; // 1.5x of 856 for crisp print DPI
    const h = 810;
    const scale = 1.5;

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    ctx.scale(scale, scale);

    const cardW = 856;
    const cardH = 540;

    const grad = ctx.createLinearGradient(0, 0, cardW, cardH);
    grad.addColorStop(0, theme.bg);
    grad.addColorStop(0.65, theme.bg);
    grad.addColorStop(1, theme.bgTint);
    drawRoundedRect(ctx, 0, 0, cardW, cardH, 28);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = theme.border;
    ctx.stroke();

    // Header brand
    drawRoundedRect(ctx, 44, 40, 38, 38, 9);
    ctx.fillStyle = theme.accent;
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = '700 30px "Space Grotesk", Arial, sans-serif';
    ctx.fillText("+", 53, 68);

    ctx.fillStyle = theme.ink;
    ctx.font = '600 14px "JetBrains Mono", monospace';
    ctx.fillText("MEDICARD", 94, 55);
    ctx.fillStyle = theme.muted;
    ctx.font = '500 11px "JetBrains Mono", monospace';
    ctx.fillText("PERSONAL HEALTH ID", 94, 72);

    // Emergency badge & Organ Donor badge
    drawRoundedRect(ctx, cardW - 154, 42, 110, 32, 6);
    ctx.fillStyle = theme.accentSoft;
    ctx.fill();
    ctx.fillStyle = theme.accent;
    ctx.font = '600 12px "JetBrains Mono", monospace';
    ctx.fillText("EMERGENCY", cardW - 135, 63);

    if (profile.organDonor) {
      drawRoundedRect(ctx, cardW - 282, 42, 116, 32, 6);
      ctx.fillStyle = "#2fa66c";
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = '700 11.5px "JetBrains Mono", monospace';
      ctx.fillText("ORGAN DONOR", cardW - 267, 63);
    }

    // Main title
    ctx.fillStyle = theme.muted;
    ctx.font = '500 12px "JetBrains Mono", monospace';
    ctx.fillText("MEDICAL IDENTIFICATION", 44, 118);

    ctx.fillStyle = theme.ink;
    ctx.font = '700 34px "Space Grotesk", "Plus Jakarta Sans", sans-serif';
    ctx.fillText("IN CASE OF", 44, 156);
    ctx.fillText("EMERGENCY", 44, 194);

    if (avatarImage) {
      ctx.save();
      drawRoundedRect(ctx, cardW - 144, 100, 100, 100, 18);
      ctx.clip();
      ctx.drawImage(avatarImage, cardW - 144, 100, 100, 100);
      ctx.restore();
      drawRoundedRect(ctx, cardW - 144, 100, 100, 100, 18);
      ctx.strokeStyle = theme.border;
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      ctx.fillStyle = theme.accent;
      ctx.font = '700 84px "Space Grotesk", Arial, sans-serif';
      ctx.fillText("+", cardW - 108, 186);
    }

    // Holder Name & Age
    ctx.fillStyle = theme.muted;
    ctx.font = '600 13px "JetBrains Mono", monospace';
    ctx.fillText("CARD HOLDER", 44, 232);
    ctx.fillText("AGE", cardW - 135, 232);

    ctx.fillStyle = theme.ink;
    ctx.font = '800 28px "Plus Jakarta Sans", sans-serif';
    ctx.fillText((profile.fullName.trim().toUpperCase() || "YOUR NAME").slice(0, 28), 44, 266);

    const validAge = validateAgeField() || "--";
    ctx.font = '700 25px "JetBrains Mono", monospace';
    ctx.fillText(validAge, cardW - 135, 266);

    ctx.strokeStyle = theme.line;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(44, 282);
    ctx.lineTo(cardW - 44, 282);
    ctx.stroke();

    // Blood Box
    drawRoundedRect(ctx, 44, 298, 178, 170, 14);
    ctx.fillStyle = theme.accent;
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = '700 14px "JetBrains Mono", monospace';
    ctx.fillText("BLOOD GROUP", 62, 354);
    const bloodVal = profile.bloodGroup || "--";
    ctx.font = bloodVal.length > 3 ? '700 29px "Space Grotesk", sans-serif' : '700 50px "Space Grotesk", sans-serif';
    ctx.fillText(bloodVal, 62, 418);

    // Allergies & Notes
    drawRoundedRect(ctx, 238, 298, cardW - 282, 78, 12);
    ctx.fillStyle = theme.surface;
    ctx.fill();
    ctx.strokeStyle = theme.surfaceBorder;
    ctx.stroke();
    ctx.fillStyle = theme.accent;
    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.fillText("ALLERGIES", 254, 321);
    ctx.fillStyle = theme.ink;
    ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
    wrapCanvasText(ctx, profile.allergies.trim() || "None specified", 254, 346, cardW - 314, 21, 2);

    drawRoundedRect(ctx, 238, 386, cardW - 282, 82, 12);
    ctx.fillStyle = theme.surface;
    ctx.fill();
    ctx.strokeStyle = theme.surfaceBorder;
    ctx.stroke();
    ctx.fillStyle = theme.accent;
    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.fillText("MEDICAL NOTES", 254, 409);
    ctx.fillStyle = theme.ink;
    ctx.font = '600 17px "Plus Jakarta Sans", sans-serif';
    const notesStr = profile.notes.trim() || "None specified";
    wrapCanvasText(ctx, notesStr, 254, 434, cardW - 314, 19, 2);

    ctx.fillStyle = theme.muted;
    ctx.font = '600 12.5px "JetBrains Mono", monospace';
    ctx.fillText(profile.organDonor ? "ORGAN DONOR • KEEP THIS CARD WITH YOU" : "KEEP THIS CARD WITH YOU", 44, cardH - 26);
    ctx.fillText("01 — 02", cardW - 106, cardH - 26);

    return canvas;
  }

  function renderBackCanvas(profile, theme) {
    const w = 1284;
    const h = 810;
    const scale = 1.5;

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    ctx.scale(scale, scale);

    const cardW = 856;
    const cardH = 540;

    const grad = ctx.createLinearGradient(0, 0, cardW, cardH);
    grad.addColorStop(0, theme.bg);
    grad.addColorStop(0.65, theme.bg);
    grad.addColorStop(1, theme.bgTint);
    drawRoundedRect(ctx, 0, 0, cardW, cardH, 28);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = theme.border;
    ctx.stroke();

    drawRoundedRect(ctx, 44, 40, 38, 38, 9);
    ctx.fillStyle = theme.accent;
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = '700 30px "Space Grotesk", Arial, sans-serif';
    ctx.fillText("+", 53, 68);

    ctx.fillStyle = theme.ink;
    ctx.font = '600 14px "JetBrains Mono", monospace';
    ctx.fillText("MEDICARD", 94, 55);
    ctx.fillStyle = theme.muted;
    ctx.font = '500 11px "JetBrains Mono", monospace';
    ctx.fillText("PERSONAL HEALTH ID", 94, 72);

    drawRoundedRect(ctx, cardW - 144, 42, 100, 32, 6);
    ctx.fillStyle = theme.accentSoft;
    ctx.fill();
    ctx.fillStyle = theme.accent;
    ctx.font = '600 12px "JetBrains Mono", monospace';
    ctx.fillText("CONTACTS", cardW - 127, 63);

    ctx.fillStyle = theme.muted;
    ctx.font = '500 12px "JetBrains Mono", monospace';
    ctx.fillText("HELP IS ONE CALL AWAY", 44, 118);

    ctx.fillStyle = theme.ink;
    ctx.font = '700 34px "Space Grotesk", "Plus Jakarta Sans", sans-serif';
    ctx.fillText("EMERGENCY", 44, 156);
    ctx.fillStyle = theme.accent;
    ctx.fillText("CONTACTS", 44, 194);

    const drawContactBox = (num, name, rel, phone, cy) => {
      drawRoundedRect(ctx, 44, cy, cardW - 88, 114, 14);
      ctx.fillStyle = theme.surface;
      ctx.fill();
      ctx.strokeStyle = theme.surfaceBorder;
      ctx.stroke();

      ctx.fillStyle = theme.accent;
      ctx.font = '700 24px "JetBrains Mono", monospace';
      ctx.fillText(num, 66, cy + 66);

      ctx.fillStyle = theme.ink;
      ctx.font = '800 23px "Plus Jakarta Sans", sans-serif';
      ctx.fillText((name || `CONTACT ${num}`).slice(0, 30), 124, cy + 44);

      ctx.fillStyle = theme.muted;
      ctx.font = '600 17px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(rel || "Relationship", 124, cy + 70);

      ctx.fillStyle = theme.accent;
      ctx.font = '600 18px "JetBrains Mono", monospace';
      ctx.fillText(phone || "Phone number", 124, cy + 97);
    };

    drawContactBox("01", profile.contact1.trim().toUpperCase(), profile.relation1.trim(), profile.phone1.trim(), 224);
    drawContactBox("02", profile.contact2.trim().toUpperCase(), profile.relation2.trim(), profile.phone2.trim(), 352);

    ctx.fillStyle = theme.muted;
    ctx.font = '600 12.5px "JetBrains Mono", monospace';
    ctx.fillText("PLEASE CONTACT THE PEOPLE ABOVE", 44, cardH - 26);
    ctx.fillText("02 — 02", cardW - 106, cardH - 26);

    return canvas;
  }

  function renderCutSheetCanvas(frontCanvas, backCanvas) {
    const sheet = document.createElement("canvas");
    // A4 Landscape proportions (~300 DPI friendly)
    sheet.width = 2780;
    sheet.height = 1965;
    const ctx = sheet.getContext("2d");

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, sheet.width, sheet.height);

    ctx.fillStyle = "#182331";
    ctx.font = '700 38px "Space Grotesk", "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = "center";
    ctx.fillText("MEDICARD — EMERGENCY IDENTITY CARD (85.6 × 54 MM EACH)", sheet.width / 2, 160);

    ctx.fillStyle = "#6e7a8c";
    ctx.font = '500 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText("Cut along the dashed borders and fold or laminate back-to-back", sheet.width / 2, 206);

    const cardW = 801; // Exact 85.6mm on 297mm A4 landscape width (2780px * 85.6 / 297)
    const cardH = Math.round(cardW * (54 / 85.6));
    const gap = 120;
    const startX = (sheet.width - (cardW * 2 + gap)) / 2;
    const startY = 420;

    // Dashed cut guides
    ctx.save();
    ctx.setLineDash([12, 10]);
    ctx.strokeStyle = "#9aa3b2";
    ctx.lineWidth = 3;
    ctx.strokeRect(startX - 10, startY - 10, cardW + 20, cardH + 20);
    ctx.strokeRect(startX + cardW + gap - 10, startY - 10, cardW + 20, cardH + 20);
    ctx.restore();

    ctx.drawImage(frontCanvas, startX, startY, cardW, cardH);
    ctx.drawImage(backCanvas, startX + cardW + gap, startY, cardW, cardH);

    ctx.fillStyle = "#6e7a8c";
    ctx.font = '600 22px "JetBrains Mono", monospace';
    ctx.fillText("FRONT (01 — 02)", startX + cardW / 2, startY + cardH + 54);
    ctx.fillText("BACK (02 — 02)", startX + cardW + gap + cardW / 2, startY + cardH + 54);

    return sheet;
  }

  function canvasToJpegBytes(canvas) {
    const dataUrl = canvas.toDataURL("image/jpeg", 0.95);
    const base64 = dataUrl.split(",")[1];
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  function buildPdfFromPages(pages) {
    const encoder = new TextEncoder();
    const chunks = [];
    let totalLen = 0;

    const pushStr = (str) => {
      const bytes = encoder.encode(str);
      chunks.push(bytes);
      totalLen += bytes.length;
    };

    const pushBytes = (bytes) => {
      chunks.push(bytes);
      totalLen += bytes.length;
    };

    pushStr("%PDF-1.4\n");

    const offsets = [0];
    // Object 1: Catalog, Object 2: Pages
    // Per page: Page obj (3i+3), Contents obj (3i+4), Image obj (3i+5)
    const pageObjIds = pages.map((_, i) => 3 + i * 3);

    offsets[1] = totalLen;
    pushStr("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

    offsets[2] = totalLen;
    pushStr(`2 0 obj\n<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pages.length} >>\nendobj\n`);

    pages.forEach((page, i) => {
      const pageId = 3 + i * 3;
      const contentsId = 4 + i * 3;
      const imgId = 5 + i * 3;
      const wPt = page.widthPt.toFixed(2);
      const hPt = page.heightPt.toFixed(2);

      offsets[pageId] = totalLen;
      pushStr(
        `${pageId} 0 obj\n` +
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${wPt} ${hPt}] ` +
        `/Resources << /XObject << /Im1 ${imgId} 0 R >> >> ` +
        `/Contents ${contentsId} 0 R >>\nendobj\n`
      );

      const streamCmd = `q ${wPt} 0 0 ${hPt} 0 0 cm /Im1 Do Q`;
      offsets[contentsId] = totalLen;
      pushStr(
        `${contentsId} 0 obj\n<< /Length ${streamCmd.length} >>\n` +
        `stream\n${streamCmd}\nendstream\nendobj\n`
      );

      offsets[imgId] = totalLen;
      pushStr(
        `${imgId} 0 obj\n` +
        `<< /Type /XObject /Subtype /Image /Width ${page.pxWidth} /Height ${page.pxHeight} ` +
        `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.jpegBytes.length} >>\n` +
        "stream\n"
      );
      pushBytes(page.jpegBytes);
      pushStr("\nendstream\nendobj\n");
    });

    const xrefOffset = totalLen;
    const objCount = 3 + pages.length * 3;
    pushStr(`xref\n0 ${objCount}\n`);
    pushStr("0000000000 65535 f \n");
    for (let id = 1; id < objCount; id += 1) {
      pushStr(`${String(offsets[id]).padStart(10, "0")} 00000 n \n`);
    }
    pushStr(
      `trailer\n<< /Size ${objCount} /Root 1 0 R >>\n` +
      `startxref\n${xrefOffset}\n%%EOF\n`
    );

    const output = new Uint8Array(totalLen);
    let pos = 0;
    chunks.forEach((chunk) => {
      output.set(chunk, pos);
      pos += chunk.length;
    });
    return new Blob([output], { type: "application/pdf" });
  }

  function downloadCardPdf() {
    const profile = getActiveProfile();

    const generateWithAvatar = (avatarImg) => {
      const frontCanvas = renderFrontCanvas(profile, cardTheme, avatarImg);
      const backCanvas = renderBackCanvas(profile, cardTheme);

      let pdfPages;
      if (store.settings.printMode === "card") {
        // Exact CR80 wallet dimensions in PDF points: 85.6mm x 54mm
        const wPt = (85.6 * 72) / 25.4;
        const hPt = (54 * 72) / 25.4;
        pdfPages = [
          {
            widthPt: wPt,
            heightPt: hPt,
            pxWidth: frontCanvas.width,
            pxHeight: frontCanvas.height,
            jpegBytes: canvasToJpegBytes(frontCanvas)
          },
          {
            widthPt: wPt,
            heightPt: hPt,
            pxWidth: backCanvas.width,
            pxHeight: backCanvas.height,
            jpegBytes: canvasToJpegBytes(backCanvas)
          }
        ];
      } else {
        const sheetCanvas = renderCutSheetCanvas(frontCanvas, backCanvas);
        pdfPages = [
          {
            widthPt: 841.89,
            heightPt: 595.28,
            pxWidth: sheetCanvas.width,
            pxHeight: sheetCanvas.height,
            jpegBytes: canvasToJpegBytes(sheetCanvas)
          }
        ];
      }

      const pdfBlob = buildPdfFromPages(pdfPages);
      const url = URL.createObjectURL(pdfBlob);
      const link = document.createElement("a");
      const slug = (profile.fullName.trim() || profile.label || "medicard")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
      link.download = `medicard-${slug || "card"}.pdf`;
      link.href = url;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      trackEvent("pdf_downloaded", { mode: store.settings.printMode });
      showToast("Emergency card PDF downloaded.");
    };

    if (profile.photo && profile.photo.startsWith("data:image/")) {
      const avatar = new Image();
      avatar.onload = () => generateWithAvatar(avatar);
      avatar.onerror = () => generateWithAvatar(null);
      avatar.src = profile.photo;
    } else {
      generateWithAvatar(null);
    }
  }

  // EVENT WIRING

  const card3d = $("card3d");
  const stage = $("stage");
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  $("frontBtn").addEventListener("click", () => showSide("front", true));
  $("backBtn").addEventListener("click", () => showSide("back", true));

  $("frontBtn").addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      showSide("back", true);
      $("backBtn").focus();
    }
  });

  $("backBtn").addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      showSide("front", true);
      $("frontBtn").focus();
    }
  });

  card3d.addEventListener("pointerdown", () => {
    pointerMoved = false;
  });

  card3d.addEventListener("pointermove", () => {
    pointerMoved = true;
  });

  card3d.addEventListener("click", (e) => {
    if (e.target.closest("a.card-phone")) return;
    if (pointerMoved && window.getSelection && window.getSelection().toString()) return;
    flipCard();
  });

  card3d.addEventListener("keydown", (e) => {
    if (e.target !== card3d) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      flipCard();
    }
  });

  stage.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || prefersReducedMotion.matches || isFlipping) return;

    const rect = stage.getBoundingClientRect();
    const rx = (e.clientX - rect.left) / rect.width;
    const ry = (e.clientY - rect.top) / rect.height;

    const baseRotateY = store.settings.side === "back" ? 180 : 0;
    card3d.classList.add("is-tilting");
    card3d.style.transform =
      `rotateY(${baseRotateY + (rx - 0.5) * 8}deg) rotateX(${-(ry - 0.5) * 8}deg)`;
    card3d.style.setProperty("--glare-x", `${Math.round(rx * 100)}%`);
    card3d.style.setProperty("--glare-y", `${Math.round(ry * 100)}%`);
    card3d.style.setProperty("--glare-opacity", "0.55");
  });

  stage.addEventListener("pointerleave", () => {
    card3d.classList.remove("is-tilting");
    card3d.style.transform = "";
    card3d.style.setProperty("--glare-opacity", "0");
  });

  // Print Mode
  $("printModeSelect").addEventListener("change", (e) => {
    applyPrintMode(e.target.value, true);
  });

  // Step Tabs
  document.querySelectorAll(".step-tab").forEach((btn) => {
    btn.addEventListener("click", () => setActiveTab(btn.dataset.tab));
  });

  $("prevStepBtn").addEventListener("click", () => {
    const idx = tabOrder.indexOf(currentTab);
    if (idx > 0) setActiveTab(tabOrder[idx - 1]);
  });

  $("nextStepBtn").addEventListener("click", () => {
    const idx = tabOrder.indexOf(currentTab);
    if (idx >= 0 && idx < tabOrder.length - 1) {
      setActiveTab(tabOrder[idx + 1]);
    } else {
      setActiveTab("all");
    }
  });

  // Form fields live update & auto-flip
  fields.forEach((id) => {
    const el = $(id);
    if (!el || el.type === "hidden") return;

    const handleChange = () => {
      if (id === "dob" && el.value) {
        const computedAge = calculateAgeFromDob(el.value);
        if (computedAge !== "") {
          $("age").value = computedAge;
        }
      }
      updateCard();
      saveStore();
    };

    el.addEventListener("input", handleChange);
    el.addEventListener("change", handleChange);

    el.addEventListener("focus", () => {
      const targetSide = el.dataset.side;
      if (targetSide && targetSide !== store.settings.side) {
        showSide(targetSide, false);
      }
    });
  });

  $("organDonor").addEventListener("change", () => {
    showSide("front", false);
    updateCard();
    saveStore();
  });

  // Blood group pill buttons
  document.querySelectorAll("#bloodPills .pill-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const current = $("bloodGroup").value;
      const next = current === btn.dataset.blood ? "" : btn.dataset.blood;
      syncBloodPills(next);
      showSide("front", false);
      updateCard();
      saveStore();
    });
  });

  // Photo Upload / Remove
  $("uploadPhotoBtn").addEventListener("click", () => $("photoInput").click());
  $("photoInput").addEventListener("change", (e) => {
    if (e.target.files && e.target.files[0]) {
      handlePhotoFile(e.target.files[0]);
      e.target.value = "";
    }
  });

  $("removePhotoBtn").addEventListener("click", () => {
    const profile = getActiveProfile();
    profile.photo = "";
    syncPhotoPreview("");
    saveStore();
    showToast("Cardholder photo removed.");
  });

  // Swap Emergency Contacts
  $("swapContactsBtn").addEventListener("click", () => {
    ["contact", "relation", "phone"].forEach((prefix) => {
      const a = $(`${prefix}1`).value;
      $(`${prefix}1`).value = $(`${prefix}2`).value;
      $(`${prefix}2`).value = a;
    });
    showSide("back", false);
    updateCard();
    saveStore();
    showToast("Primary and secondary contacts swapped.");
  });

  // Profiles Management
  $("profileSelect").addEventListener("change", (e) => {
    store.activeProfileId = e.target.value;
    populateFormFromProfile();
    renderProfileSelect();
    saveStore();
  });

  $("newProfileBtn").addEventListener("click", () => {
    openPrompt("New card profile name", `Family Member ${store.profiles.length + 1}`, (name) => {
      const id = `p_${Date.now()}`;
      const newProfile = createEmptyProfile(id, name);
      store.profiles.push(newProfile);
      store.activeProfileId = id;
      renderProfileSelect();
      populateFormFromProfile();
      saveStore();
      trackEvent("profile_created");
      showToast(`Created profile "${name}".`);
    });
  });

  $("renameProfileBtn").addEventListener("click", () => {
    const profile = getActiveProfile();
    openPrompt("Rename current profile", profile.label, (name) => {
      profile.label = name;
      renderProfileSelect();
      saveStore();
      showToast(`Renamed profile to "${name}".`);
    });
  });

  $("deleteProfileBtn").addEventListener("click", () => {
    if (store.profiles.length <= 1) return;
    const profile = getActiveProfile();
    openConfirm(
      "Delete card profile?",
      `Are you sure you want to permanently delete "${profile.label}"?`,
      "Delete profile",
      () => {
        closeConfirm();
        store.profiles = store.profiles.filter((p) => p.id !== profile.id);
        store.activeProfileId = store.profiles[0].id;
        renderProfileSelect();
        populateFormFromProfile();
        saveStore();
        showToast(`Deleted "${profile.label}".`);
      }
    );
  });

  // Prompt & Modal Confirm controls
  $("promptSaveBtn").addEventListener("click", () => {
    const val = $("promptInput").value.trim();
    if (!val) {
      $("promptInput").focus();
      return;
    }
    const cb = pendingPromptAction;
    closePrompt();
    if (typeof cb === "function") cb(val);
  });

  $("promptInput").addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      $("promptSaveBtn").click();
    }
  });

  $("promptCancelBtn").addEventListener("click", closePrompt);

  $("confirmActionBtn").addEventListener("click", () => {
    if (typeof pendingConfirmAction === "function") {
      pendingConfirmAction();
    }
  });

  $("cancelActionBtn").addEventListener("click", closeConfirm);

  $("confirmModal").addEventListener("click", (e) => {
    if (e.target === $("confirmModal")) {
      closeConfirm();
    }
  });

  // Sample, Reset (with Popup Confirm), PDF Download, Print
  $("sampleBtn").addEventListener("click", () => {
    const profile = getActiveProfile();
    const applySample = () => {
      fields.forEach((f) => {
        profile[f] = sampleProfile[f] || "";
      });
      profile.organDonor = sampleProfile.organDonor;
      populateFormFromProfile();
      saveStore();
      trackEvent("sample_loaded");
      showToast("Sample emergency card loaded.");
    };

    if (hasAnyProfileData(profile)) {
      openConfirm(
        "Replace current details?",
        `Fill "${profile.label}" with sample emergency card information?`,
        "Fill sample",
        () => {
          closeConfirm();
          applySample();
        }
      );
      return;
    }
    applySample();
  });

  $("clearBtn").addEventListener("click", () => {
    const profile = getActiveProfile();
    openConfirm(
      "Reset emergency card?",
      `Are you sure you want to clear all saved details and contacts on "${profile.label}"?`,
      "Yes, Reset",
      () => {
        closeConfirm();
        const label = profile.label;
        const id = profile.id;
        const blank = createEmptyProfile(id, label);
        Object.assign(profile, blank);
        populateFormFromProfile();
        saveStore();
        showSide("front", true);
        showToast(`All details on "${label}" have been reset.`);
      }
    );
  });

  $("downloadPdfBtn").addEventListener("click", () => {
    const profile = getActiveProfile();
    if (!hasAnyProfileData(profile)) {
      openConfirm(
        "Download blank PDF?",
        "Your emergency card is currently empty. Do you want to download a blank PDF anyway?",
        "Download PDF",
        () => {
          closeConfirm();
          downloadCardPdf();
        }
      );
      return;
    }
    downloadCardPdf();
  });

  $("printBtn").addEventListener("click", () => {
    const profile = getActiveProfile();
    if (!hasAnyProfileData(profile)) {
      openConfirm(
        "Print blank card?",
        "Your emergency card is currently empty. Print a blank card anyway?",
        "Print blank",
        () => {
          closeConfirm();
          trackEvent("card_printed", { mode: store.settings.printMode });
          window.print();
        }
      );
      return;
    }
    trackEvent("card_printed", { mode: store.settings.printMode });
    window.print();
  });

  $("emergencyForm").addEventListener("submit", (e) => e.preventDefault());

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!$("confirmModal").hidden) closeConfirm();
      if (!$("promptBar").hidden) closePrompt();
    }
  });

  // INITIALIZE

  setMaxDobToday();
  loadStore();
  applyPrintMode(store.settings.printMode, false);
  renderProfileSelect();
  populateFormFromProfile();
  showSide(store.settings.side, false);

})();
