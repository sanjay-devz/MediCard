export const PROFILE_FIELDS = [
  'fullName',
  'age',
  'dob',
  'bloodGroup',
  'allergies',
  'notes',
  'contact1',
  'relation1',
  'phone1',
  'contact2',
  'relation2',
  'phone2',
];

export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export const RELATION_SUGGESTIONS = [
  'Spouse',
  'Parent',
  'Sibling',
  'Partner',
  'Friend',
  'Primary Doctor',
  'Neighbor',
];

export const SAMPLE_PROFILE = {
  fullName: 'Alex Morgan',
  age: '29',
  dob: '1997-05-14',
  bloodGroup: 'O+',
  allergies: 'Penicillin, Peanuts',
  notes: 'Carries rescue inhaler in right pocket. Mild seasonal allergies.',
  contact1: 'Jordan Morgan',
  relation1: 'Spouse',
  phone1: '+1 555 014 2890',
  contact2: 'Dr. Priya Nair',
  relation2: 'Primary Doctor',
  phone2: '+1 555 019 4412',
  organDonor: true,
  photo: '',
};

export const STORAGE_KEY = 'medicard.studio.v3';
export const LEGACY_STORAGE_KEY = 'medicard.emergency.card.v2';

const CARD_THEME = {
  bg: '#ffffff',
  bgTint: '#fff0f0',
  border: '#efb9bc',
  accent: '#c91520',
  accentSoft: '#fff0f0',
  ink: '#182331',
  muted: '#6e7a8c',
  surface: '#f7f8fa',
  surfaceBorder: '#edf0f3',
  line: '#e8eaf0',
};

export function createEmptyProfile(id, label) {
  const profile = {
    id,
    label,
    organDonor: false,
    photo: '',
  };
  PROFILE_FIELDS.forEach((field) => {
    profile[field] = '';
  });
  return profile;
}

export function getDefaultStore() {
  return {
    activeProfileId: 'default',
    profiles: [createEmptyProfile('default', 'My Card')],
    settings: {
      printMode: 'sheet',
      side: 'front',
    },
  };
}

export function loadStoredData() {
  const fallback = getDefaultStore();
  try {
    const rawV3 = localStorage.getItem(STORAGE_KEY);
    if (rawV3) {
      const parsed = JSON.parse(rawV3);
      if (parsed && Array.isArray(parsed.profiles) && parsed.profiles.length > 0) {
        const profiles = parsed.profiles.map((p, idx) => {
          const base = createEmptyProfile(
            typeof p.id === 'string' ? p.id : `p_${idx}`,
            typeof p.label === 'string' && p.label.trim() ? p.label.trim() : `Card ${idx + 1}`
          );
          PROFILE_FIELDS.forEach((f) => {
            if (typeof p[f] === 'string') base[f] = p[f];
          });
          base.organDonor = Boolean(p.organDonor);
          base.photo = typeof p.photo === 'string' ? p.photo : '';
          return base;
        });

        const activeExists = profiles.some((p) => p.id === parsed.activeProfileId);
        return {
          store: {
            activeProfileId: activeExists ? parsed.activeProfileId : profiles[0].id,
            profiles,
            settings: {
              printMode: parsed.settings?.printMode === 'card' ? 'card' : 'sheet',
              side: parsed.settings?.side === 'back' ? 'back' : 'front',
            },
          },
          error: false,
        };
      }
    }

    const rawV2 = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (rawV2) {
      const parsedV2 = JSON.parse(rawV2);
      if (parsedV2 && typeof parsedV2 === 'object') {
        const sourceFields =
          parsedV2.fields && typeof parsedV2.fields === 'object' ? parsedV2.fields : parsedV2;
        const profile = fallback.profiles[0];
        PROFILE_FIELDS.forEach((f) => {
          if (typeof sourceFields[f] === 'string') profile[f] = sourceFields[f];
        });
        fallback.settings.side = parsedV2.side === 'back' ? 'back' : 'front';
      }
    }

    return { store: fallback, error: false };
  } catch (err) {
    console.warn('Unable to load Medicard data.', err);
    return { store: fallback, error: true };
  }
}

export function hasAnyProfileData(profile) {
  return (
    PROFILE_FIELDS.some((id) => (profile[id] || '').trim().length > 0) ||
    Boolean(profile.organDonor) ||
    Boolean(profile.photo)
  );
}

export function getTodayDateString() {
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function calculateAgeFromDob(dobString) {
  if (!dobString) return '';
  const parts = dobString.split('-').map(Number);
  if (parts.length !== 3) return '';

  const birth = new Date(parts[0], parts[1] - 1, parts[2]);
  const today = new Date();
  if (Number.isNaN(birth.getTime()) || birth > today) return '';

  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age -= 1;
  }
  return age >= 0 && age <= 130 ? String(age) : '';
}

export function validateAge(rawValue) {
  const raw = (rawValue || '').trim();
  if (!raw) return { formatted: '', error: '' };
  if (!/^\d+$/.test(raw)) return { formatted: '', error: 'Enter a whole number.' };

  const ageNum = Number(raw);
  if (ageNum < 0 || ageNum > 130) {
    return { formatted: '', error: 'Age must be 0 to 130.' };
  }
  return { formatted: `${ageNum} ${ageNum === 1 ? 'YR' : 'YRS'}`, error: '' };
}

export function validatePhone(rawValue) {
  const value = (rawValue || '').trim();
  if (!value) return { valid: false, error: '' };

  const validChars = /^[+\d\s().\-xX*#]+$/.test(value);
  const digitCount = (value.match(/\d/g) || []).length;

  if (!validChars) {
    return { valid: false, error: 'Use digits, +, spaces, dashes, or parentheses.' };
  }
  if (digitCount < 3) {
    return { valid: false, error: 'Enter at least 3 digits.' };
  }
  return { valid: true, error: '' };
}

export function getDialableHref(rawValue) {
  const trimmed = (rawValue || '').trim();
  if (!trimmed) return null;
  const dialable = trimmed.replace(/[^+\d]/g, '');
  return /\d{3,}/.test(dialable) ? `tel:${dialable}` : null;
}

export function computeReadiness(profile, formattedAge, validPhone1) {
  const checks = [
    Boolean((profile.fullName || '').trim()),
    Boolean(formattedAge),
    Boolean(profile.bloodGroup),
    Boolean((profile.allergies || '').trim() || (profile.notes || '').trim()),
    Boolean((profile.contact1 || '').trim() && validPhone1),
  ];

  const completed = checks.filter(Boolean).length;
  const pct = Math.round((completed / checks.length) * 100);

  let label = 'Needs details';
  if (pct === 100) label = 'Emergency Ready';
  else if (pct >= 60) label = 'Almost Ready';
  else if (pct > 0) label = 'In Progress';

  return { pct, label };
}

export function resizePhotoFile(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file.'));
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 240;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');

        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;

        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => reject(new Error('Could not read image file.'));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.readAsDataURL(file);
  });
}

// PURE-JS CANVAS -> PDF GENERATOR

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = text.split(/\s+/);
  let line = '';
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
  const w = 1284;
  const h = 810;
  const scale = 1.5;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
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
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 32px "Space Grotesk", Arial, sans-serif';
  ctx.fillText('+', 53, 68);

  ctx.fillStyle = theme.ink;
  ctx.font = '600 14px "JetBrains Mono", monospace';
  ctx.fillText('MEDICARD', 94, 55);
  ctx.fillStyle = theme.muted;
  ctx.font = '500 11px "JetBrains Mono", monospace';
  ctx.fillText('PERSONAL HEALTH ID', 94, 72);

  // Emergency & Organ Donor badges
  drawRoundedRect(ctx, cardW - 154, 42, 110, 32, 6);
  ctx.fillStyle = theme.accentSoft;
  ctx.fill();
  ctx.fillStyle = theme.accent;
  ctx.font = '600 12px "JetBrains Mono", monospace';
  ctx.fillText('EMERGENCY', cardW - 135, 63);

  if (profile.organDonor) {
    drawRoundedRect(ctx, cardW - 282, 42, 116, 32, 6);
    ctx.fillStyle = '#2fa66c';
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 11.5px "JetBrains Mono", monospace';
    ctx.fillText('ORGAN DONOR', cardW - 267, 63);
  }

  // Main title
  ctx.fillStyle = theme.muted;
  ctx.font = '500 12px "JetBrains Mono", monospace';
  ctx.fillText('MEDICAL IDENTIFICATION', 44, 118);

  ctx.fillStyle = theme.ink;
  ctx.font = '700 34px "Space Grotesk", "Plus Jakarta Sans", sans-serif';
  ctx.fillText('IN CASE OF', 44, 156);
  ctx.fillText('EMERGENCY', 44, 194);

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
    ctx.font = '800 84px "Space Grotesk", Arial, sans-serif';
    ctx.fillText('+', cardW - 108, 186);
  }

  // Holder Name & Age
  ctx.fillStyle = theme.muted;
  ctx.font = '600 13px "JetBrains Mono", monospace';
  ctx.fillText('CARD HOLDER', 44, 232);
  ctx.fillText('AGE', cardW - 135, 232);

  ctx.fillStyle = theme.ink;
  ctx.font = '800 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText((profile.fullName.trim().toUpperCase() || 'YOUR NAME').slice(0, 28), 44, 266);

  const validAge = validateAge(profile.age).formatted || '--';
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
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 14px "JetBrains Mono", monospace';
  ctx.fillText('BLOOD GROUP', 62, 354);
  const bloodVal = profile.bloodGroup || '--';
  ctx.font =
    bloodVal.length > 3
      ? '700 29px "Space Grotesk", sans-serif'
      : '700 50px "Space Grotesk", sans-serif';
  ctx.fillText(bloodVal, 62, 418);

  // Allergies & Notes
  drawRoundedRect(ctx, 238, 298, cardW - 282, 78, 12);
  ctx.fillStyle = theme.surface;
  ctx.fill();
  ctx.strokeStyle = theme.surfaceBorder;
  ctx.stroke();
  ctx.fillStyle = theme.accent;
  ctx.font = '700 13px "JetBrains Mono", monospace';
  ctx.fillText('ALLERGIES', 254, 321);
  ctx.fillStyle = theme.ink;
  ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
  wrapCanvasText(ctx, profile.allergies.trim() || 'None specified', 254, 346, cardW - 314, 21, 2);

  drawRoundedRect(ctx, 238, 386, cardW - 282, 82, 12);
  ctx.fillStyle = theme.surface;
  ctx.fill();
  ctx.strokeStyle = theme.surfaceBorder;
  ctx.stroke();
  ctx.fillStyle = theme.accent;
  ctx.font = '700 13px "JetBrains Mono", monospace';
  ctx.fillText('MEDICAL NOTES', 254, 409);
  ctx.fillStyle = theme.ink;
  ctx.font = '600 17px "Plus Jakarta Sans", sans-serif';
  const notesStr = profile.notes.trim() || 'None specified';
  wrapCanvasText(ctx, notesStr, 254, 434, cardW - 314, 19, 2);

  ctx.fillStyle = theme.muted;
  ctx.font = '600 12.5px "JetBrains Mono", monospace';
  ctx.fillText(
    profile.organDonor ? 'ORGAN DONOR • KEEP THIS CARD WITH YOU' : 'KEEP THIS CARD WITH YOU',
    44,
    cardH - 26
  );
  ctx.fillText('01 — 02', cardW - 106, cardH - 26);

  return canvas;
}

function renderBackCanvas(profile, theme) {
  const w = 1284;
  const h = 810;
  const scale = 1.5;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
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
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 32px "Space Grotesk", Arial, sans-serif';
  ctx.fillText('+', 53, 68);

  ctx.fillStyle = theme.ink;
  ctx.font = '600 14px "JetBrains Mono", monospace';
  ctx.fillText('MEDICARD', 94, 55);
  ctx.fillStyle = theme.muted;
  ctx.font = '500 11px "JetBrains Mono", monospace';
  ctx.fillText('PERSONAL HEALTH ID', 94, 72);

  drawRoundedRect(ctx, cardW - 144, 42, 100, 32, 6);
  ctx.fillStyle = theme.accentSoft;
  ctx.fill();
  ctx.fillStyle = theme.accent;
  ctx.font = '600 12px "JetBrains Mono", monospace';
  ctx.fillText('CONTACTS', cardW - 127, 63);

  ctx.fillStyle = theme.muted;
  ctx.font = '500 12px "JetBrains Mono", monospace';
  ctx.fillText('HELP IS ONE CALL AWAY', 44, 118);

  ctx.fillStyle = theme.ink;
  ctx.font = '700 34px "Space Grotesk", "Plus Jakarta Sans", sans-serif';
  ctx.fillText('EMERGENCY', 44, 156);
  ctx.fillStyle = theme.accent;
  ctx.fillText('CONTACTS', 44, 194);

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
    ctx.fillText(rel || 'Relationship', 124, cy + 70);

    ctx.fillStyle = theme.accent;
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.fillText(phone || 'Phone number', 124, cy + 97);
  };

  drawContactBox(
    '01',
    profile.contact1.trim().toUpperCase(),
    profile.relation1.trim(),
    profile.phone1.trim(),
    224
  );
  drawContactBox(
    '02',
    profile.contact2.trim().toUpperCase(),
    profile.relation2.trim(),
    profile.phone2.trim(),
    352
  );

  ctx.fillStyle = theme.muted;
  ctx.font = '600 12.5px "JetBrains Mono", monospace';
  ctx.fillText('PLEASE CONTACT THE PEOPLE ABOVE', 44, cardH - 26);
  ctx.fillText('02 — 02', cardW - 106, cardH - 26);

  return canvas;
}

function renderCutSheetCanvas(frontCanvas, backCanvas) {
  const sheet = document.createElement('canvas');
  sheet.width = 2780;
  sheet.height = 1965;
  const ctx = sheet.getContext('2d');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, sheet.width, sheet.height);

  ctx.fillStyle = '#182331';
  ctx.font = '700 38px "Space Grotesk", "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MEDICARD — EMERGENCY IDENTITY CARD (85.6 × 54 MM EACH)', sheet.width / 2, 160);

  ctx.fillStyle = '#6e7a8c';
  ctx.font = '500 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Cut along the dashed borders and fold or laminate back-to-back', sheet.width / 2, 206);

  const cardW = 801;
  const cardH = Math.round(cardW * (54 / 85.6));
  const gap = 120;
  const startX = (sheet.width - (cardW * 2 + gap)) / 2;
  const startY = 420;

  ctx.save();
  ctx.setLineDash([12, 10]);
  ctx.strokeStyle = '#9aa3b2';
  ctx.lineWidth = 3;
  ctx.strokeRect(startX - 10, startY - 10, cardW + 20, cardH + 20);
  ctx.strokeRect(startX + cardW + gap - 10, startY - 10, cardW + 20, cardH + 20);
  ctx.restore();

  ctx.drawImage(frontCanvas, startX, startY, cardW, cardH);
  ctx.drawImage(backCanvas, startX + cardW + gap, startY, cardW, cardH);

  ctx.fillStyle = '#6e7a8c';
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillText('FRONT (01 — 02)', startX + cardW / 2, startY + cardH + 54);
  ctx.fillText('BACK (02 — 02)', startX + cardW + gap + cardW / 2, startY + cardH + 54);

  return sheet;
}

function canvasToJpegBytes(canvas) {
  const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
  const base64 = dataUrl.split(',')[1];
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

  pushStr('%PDF-1.4\n');

  const offsets = [0];
  const pageObjIds = pages.map((_, i) => 3 + i * 3);

  offsets[1] = totalLen;
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  offsets[2] = totalLen;
  pushStr(
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>\nendobj\n`
  );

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
        'stream\n'
    );
    pushBytes(page.jpegBytes);
    pushStr('\nendstream\nendobj\n');
  });

  const xrefOffset = totalLen;
  const objCount = 3 + pages.length * 3;
  pushStr(`xref\n0 ${objCount}\n`);
  pushStr('0000000000 65535 f \n');
  for (let id = 1; id < objCount; id += 1) {
    pushStr(`${String(offsets[id]).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size ${objCount} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`);

  const output = new Uint8Array(totalLen);
  let pos = 0;
  chunks.forEach((chunk) => {
    output.set(chunk, pos);
    pos += chunk.length;
  });
  return new Blob([output], { type: 'application/pdf' });
}

export function downloadCardPdf(profile, printMode) {
  return new Promise((resolve) => {
    const generateWithAvatar = (avatarImg) => {
      const frontCanvas = renderFrontCanvas(profile, CARD_THEME, avatarImg);
      const backCanvas = renderBackCanvas(profile, CARD_THEME);

      let pdfPages;
      if (printMode === 'card') {
        const wPt = (85.6 * 72) / 25.4;
        const hPt = (54 * 72) / 25.4;
        pdfPages = [
          {
            widthPt: wPt,
            heightPt: hPt,
            pxWidth: frontCanvas.width,
            pxHeight: frontCanvas.height,
            jpegBytes: canvasToJpegBytes(frontCanvas),
          },
          {
            widthPt: wPt,
            heightPt: hPt,
            pxWidth: backCanvas.width,
            pxHeight: backCanvas.height,
            jpegBytes: canvasToJpegBytes(backCanvas),
          },
        ];
      } else {
        const sheetCanvas = renderCutSheetCanvas(frontCanvas, backCanvas);
        pdfPages = [
          {
            widthPt: 841.89,
            heightPt: 595.28,
            pxWidth: sheetCanvas.width,
            pxHeight: sheetCanvas.height,
            jpegBytes: canvasToJpegBytes(sheetCanvas),
          },
        ];
      }

      const pdfBlob = buildPdfFromPages(pdfPages);
      const url = URL.createObjectURL(pdfBlob);
      const link = document.createElement('a');
      const slug = (profile.fullName.trim() || profile.label || 'medicard')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      link.download = `medicard-${slug || 'card'}.pdf`;
      link.href = url;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      resolve();
    };

    if (profile.photo && profile.photo.startsWith('data:image/')) {
      const avatar = new Image();
      avatar.onload = () => generateWithAvatar(avatar);
      avatar.onerror = () => generateWithAvatar(null);
      avatar.src = profile.photo;
    } else {
      generateWithAvatar(null);
    }
  });
}
