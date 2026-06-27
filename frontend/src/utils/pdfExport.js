/**
 * pdfExport.js — Professional IP Intelligence PDF Report Generator
 * Uses jsPDF with hand-crafted layout: no emojis, no html2canvas.
 * Corporate-grade template with clean typography and elegant structure.
 */

// ─── Color Palette ────────────────────────────────────────────────────────────
const C = {
  // Blues
  accent:      [37,  99,  235],   // #2563eb  — primary brand blue
  accentLight: [96, 165, 250],    // #60a5fa  — lighter blue
  accentDark:  [29,  78, 216],    // #1d4ed8  — darker blue

  // Backgrounds
  pageBg:    [248, 250, 252],     // #f8fafc  — near-white page bg
  headerBg:  [15,  23,  42],     // #0f172a  — dark navy header
  sectionBg: [241, 245, 249],    // #f1f5f9  — slate-100 section bg
  rowAlt:    [248, 250, 252],    // #f8fafc  — alternate row
  white:     [255, 255, 255],

  // Text
  textPrimary:   [15,  23,  42],  // #0f172a  — slate-900
  textSecondary: [71,  85, 105],  // #475569  — slate-600
  textMuted:     [148, 163, 184], // #94a3b8  — slate-400
  textLight:     [255, 255, 255],

  // Borders
  borderLight: [226, 232, 240],   // #e2e8f0  — slate-200
  borderMid:   [148, 163, 184],   // #94a3b8  — slate-400

  // Risk
  riskLow:      [5,  150,  105],  // emerald-600
  riskMedium:   [217, 119,   6],  // amber-600
  riskHigh:     [234,  88,  12],  // orange-600
  riskCritical: [220,  38,  38],  // red-600

  // Status
  safe:    [5,  150, 105],        // emerald
  danger:  [220, 38,  38],        // red
  neutral: [71,  85, 105],        // slate-600
};

const RISK_COLOR = {
  Low:      C.riskLow,
  Medium:   C.riskMedium,
  High:     C.riskHigh,
  Critical: C.riskCritical,
};

const val = (v, fallback = 'N/A') =>
  v !== undefined && v !== null && v !== '' ? String(v) : fallback;

// ─── Main Export Function ─────────────────────────────────────────────────────
export const generatePdfReport = async (data) => {
  const { jsPDF } = await import('jspdf');

  const loc    = data.location || {};
  const net    = data.network  || {};
  const threat = data.threat   || {};
  const ai     = data.ai       || {};
  const ip     = data.ip || data.domain || 'Unknown';
  const riskLevel  = data.riskLevel || 'Low';
  const riskScore  = data.riskScore  ?? 0;
  const riskColor  = RISK_COLOR[riskLevel] || C.riskLow;
  const generated  = new Date().toLocaleString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
    hour: '2-digit', minute: '2-digit', timeZoneName: 'short',
  });

  const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
  const PW = pdf.internal.pageSize.getWidth();   // 210 mm
  const PH = pdf.internal.pageSize.getHeight();  // 297 mm
  const ML = 16;   // left margin
  const MR = PW - 16; // right margin
  const CW = MR - ML; // usable width

  // current Y cursor
  let y = 0;

  // ─── Primitive helpers ───────────────────────────────────────────────────────
  const rgb  = (...args) => pdf.setFillColor(...(args.length === 1 ? args[0] : args));
  const drwc = (...args) => pdf.setDrawColor(...(args.length === 1 ? args[0] : args));
  const txt  = (str, tx, ty, opts = {}) => pdf.text(String(str ?? ''), tx, ty, opts);

  const font = (size, style = 'normal', color = C.textPrimary) => {
    pdf.setFontSize(size);
    pdf.setFont('helvetica', style);
    pdf.setTextColor(...color);
  };

  const lineH = (color = C.borderLight, lw = 0.25) => {
    drwc(color);
    pdf.setLineWidth(lw);
  };

  // ─── Page management ────────────────────────────────────────────────────────
  const addPageBg = () => {
    rgb(C.pageBg);
    pdf.rect(0, 0, PW, PH, 'F');
  };

  const newPage = () => {
    pdf.addPage();
    addPageBg();
    y = 20;
  };

  const guard = (needed = 22) => {
    if (y + needed > PH - 20) newPage();
  };

  // ─── Decorative helpers ──────────────────────────────────────────────────────
  /**
   * Draws a small filled circle (dot)
   */
  const dot = (dx, dy, r, color) => {
    rgb(color);
    pdf.circle(dx, dy, r, 'F');
  };

  /**
   * Draws a horizontal rule
   */
  const rule = (rx = ML, rw = CW, ry = y, color = C.borderLight, lw = 0.3) => {
    lineH(color, lw);
    pdf.line(rx, ry, rx + rw, ry);
  };

  /**
   * Draws a filled rounded rectangle (pill / badge)
   */
  const pill = (px, py, pw, ph, color, radius = 2) => {
    rgb(color);
    pdf.roundedRect(px, py, pw, ph, radius, radius, 'F');
  };

  /**
   * Renders text with automatic word-wrap, returns new y after text
   */
  const wrappedText = (str, tx, ty, maxW, lineSpacing = 5.2) => {
    if (!str) return ty;
    const lines = pdf.splitTextToSize(String(str), maxW);
    lines.forEach((l) => {
      guard(lineSpacing + 2);
      txt(l, tx, ty);
      ty += lineSpacing;
    });
    return ty;
  };

  // ─── Section header ──────────────────────────────────────────────────────────
  const sectionHeader = (title, subtitle = '') => {
    guard(20);
    // Left accent stripe
    rgb(C.accent);
    pdf.rect(ML, y, 3, subtitle ? 11 : 8, 'F');

    font(10, 'bold', C.textPrimary);
    txt(title, ML + 7, y + 5.5);

    if (subtitle) {
      font(7.5, 'normal', C.textSecondary);
      txt(subtitle, ML + 7, y + 10);
    }

    y += (subtitle ? 11 : 8) + 5;

    // Thin underline
    rule(ML, CW, y - 3, C.borderLight, 0.25);
  };

  // ─── Key-value data row ───────────────────────────────────────────────────────
  /**
   * @param {string} label
   * @param {string|number} value
   * @param {number} rowN — row index, used for alt shading
   */
  const dataRow = (label, value, rowN = 0) => {
    guard(9);
    if (rowN % 2 === 1) {
      rgb(C.rowAlt);
      pdf.rect(ML, y, CW, 8.5, 'F');
    }
    font(8.2, 'normal', C.textMuted);
    txt(label, ML + 4, y + 5.5);

    font(8.5, 'bold', C.textPrimary);
    const valueStr = val(value);
    const maxValW  = CW * 0.55;
    const lines    = pdf.splitTextToSize(valueStr, maxValW);
    txt(lines[0] ?? '', ML + CW * 0.42, y + 5.5);

    if (lines.length > 1) {
      font(8, 'normal', C.textPrimary);
      lines.slice(1).forEach((l, i) => {
        y += 5;
        guard(6);
        txt(l, ML + CW * 0.42, y + 5.5);
      });
    }

    lineH(C.borderLight, 0.2);
    pdf.line(ML, y + 8.5, MR, y + 8.5);
    y += 8.5;
  };

  // ─── Threat indicator row ─────────────────────────────────────────────────────
  const threatRow = (label, displayVal, isDetected, rowN = 0) => {
    guard(9);
    if (rowN % 2 === 1) {
      rgb(C.rowAlt);
      pdf.rect(ML, y, CW, 8.5, 'F');
    }
    const statusColor = isDetected ? C.danger : C.safe;
    dot(ML + 6, y + 4.3, 1.8, statusColor);

    font(8.2, 'normal', C.textMuted);
    txt(label, ML + 11, y + 5.5);

    font(8.5, isDetected ? 'bold' : 'normal', statusColor);
    txt(displayVal, ML + CW * 0.42, y + 5.5);

    lineH(C.borderLight, 0.2);
    pdf.line(ML, y + 8.5, MR, y + 8.5);
    y += 8.5;
  };

  // ─── Tag chips ────────────────────────────────────────────────────────────────
  const tagChips = (tags) => {
    if (!tags?.length) return;
    guard(12);
    let tx = ML + 4;
    let ty = y;
    tags.forEach((tag) => {
      const w = pdf.getStringUnitWidth(tag) * 8 / pdf.internal.scaleFactor + 8;
      if (tx + w > MR - 4) { tx = ML + 4; ty += 8; guard(8); }
      pill(tx, ty - 0.5, w, 6.5, C.sectionBg, 2);
      lineH(C.borderLight, 0.3);
      pdf.roundedRect(tx, ty - 0.5, w, 6.5, 2, 2, 'S');
      font(7, 'normal', C.textSecondary);
      txt(tag, tx + w / 2, ty + 4, { align: 'center' });
      tx += w + 4;
    });
    y = ty + 10;
  };

  // ─── Footer ───────────────────────────────────────────────────────────────────
  const drawFooters = () => {
    const total = pdf.internal.getNumberOfPages();
    for (let i = 1; i <= total; i++) {
      pdf.setPage(i);
      const fy = PH - 10;
      lineH(C.borderLight, 0.4);
      pdf.line(ML, fy - 3, MR, fy - 3);

      font(7, 'normal', C.textMuted);
      txt('IP Address Intelligence  •  Confidential', ML, fy + 1);
      txt(`Page ${i} of ${total}`, MR, fy + 1, { align: 'right' });

      // Center: date
      font(7, 'normal', C.textMuted);
      txt(generated, PW / 2, fy + 1, { align: 'center' });
    }
  };

  // ═══════════════════════════════════════════════════════════════════════════
  //  PAGE 1 — COVER HEADER
  // ═══════════════════════════════════════════════════════════════════════════
  addPageBg();

  // ── Full-bleed dark header band ───────────────────────────────────────────
  const HEADER_H = 62;
  rgb(C.headerBg);
  pdf.rect(0, 0, PW, HEADER_H, 'F');

  // Accent blue left stripe (thick)
  rgb(C.accent);
  pdf.rect(0, 0, 5, HEADER_H, 'F');

  // Decorative dot grid (top-right corner)
  const dotPositions = [
    [MR - 4, 6], [MR - 11, 6], [MR - 18, 6],
    [MR - 4, 12], [MR - 11, 12], [MR - 18, 12],
    [MR - 4, 18], [MR - 11, 18], [MR - 18, 18],
  ];
  dotPositions.forEach(([dx, dy]) => dot(dx, dy, 1, [37, 55, 85]));

  // Thin accent line below header
  rgb(C.accent);
  pdf.rect(0, HEADER_H, PW, 1.5, 'F');

  // Company / App label
  font(7.5, 'bold', C.accentLight);
  txt('IP ADDRESS INTELLIGENCE  —  THREAT ANALYSIS REPORT', ML + 6, 13);

  // Divider line inside header
  lineH([37, 55, 85], 0.4);
  pdf.line(ML + 6, 17, MR, 17);

  // IP Address (large)
  font(26, 'bold', C.white);
  txt(ip, ML + 6, 36);

  // Resolved label (if domain)
  if (data.domain && data.primaryIp) {
    font(8, 'normal', C.accentLight);
    txt(`Resolved: ${data.primaryIp}`, ML + 6, 43);
  }

  // Generated date
  font(7.5, 'normal', [148, 163, 184]);
  txt(`Generated: ${generated}`, ML + 6, 56);

  // ── Risk badge (header top-right) ─────────────────────────────────────────
  const BADGE_W = 50;
  const BADGE_H = 16;
  const BADGE_X = MR - BADGE_W;
  const BADGE_Y = HEADER_H - BADGE_H - 8;

  pill(BADGE_X, BADGE_Y, BADGE_W, BADGE_H, riskColor, 3);
  font(7, 'bold', C.white);
  txt('RISK LEVEL', BADGE_X + BADGE_W / 2, BADGE_Y + 5, { align: 'center' });
  font(12, 'bold', C.white);
  txt(riskLevel.toUpperCase(), BADGE_X + BADGE_W / 2, BADGE_Y + 13, { align: 'center' });

  // Score bar (right side, below badge)
  const SCORE_Y = HEADER_H - 6;
  font(7, 'normal', [148, 163, 184]);
  txt(`Threat Score: ${riskScore} / 100`, MR, SCORE_Y, { align: 'right' });

  // ── Summary info strip (just below header) ────────────────────────────────
  const STRIP_Y = HEADER_H + 1.5 + 4;
  const STRIP_H = 20;
  rgb(C.sectionBg);
  pdf.rect(0, STRIP_Y, PW, STRIP_H, 'F');

  lineH(C.borderLight, 0.3);
  pdf.line(0, STRIP_Y, PW, STRIP_Y);
  pdf.line(0, STRIP_Y + STRIP_H, PW, STRIP_Y + STRIP_H);

  // 4 summary items across the strip
  const summaryItems = [
    { label: 'Country',  value: val(loc.country)  },
    { label: 'City',     value: val(loc.city)      },
    { label: 'ISP',      value: val(net.isp)       },
    { label: 'ASN',      value: val(net.asn)       },
  ];
  const colW = CW / summaryItems.length;
  summaryItems.forEach((item, i) => {
    const sx = ML + i * colW;
    font(7, 'normal', C.textMuted);
    txt(item.label.toUpperCase(), sx + colW / 2, STRIP_Y + 7, { align: 'center' });
    font(8.5, 'bold', C.textPrimary);
    const lines = pdf.splitTextToSize(item.value, colW - 4);
    txt(lines[0], sx + colW / 2, STRIP_Y + 14, { align: 'center' });

    // Vertical divider between items
    if (i < summaryItems.length - 1) {
      lineH(C.borderLight, 0.3);
      pdf.line(sx + colW, STRIP_Y + 3, sx + colW, STRIP_Y + STRIP_H - 3);
    }
  });

  y = STRIP_Y + STRIP_H + 10;

  // ═══════════════════════════════════════════════════════════════════════════
  //  SECTION 1 — LOCATION DETAILS
  // ═══════════════════════════════════════════════════════════════════════════
  sectionHeader('LOCATION DETAILS', 'Geolocation intelligence based on IP routing data');

  let rowIdx = 0;
  if (loc.country)    dataRow('Country',     loc.country,     rowIdx++);
  if (loc.region)     dataRow('Region / State', loc.region,   rowIdx++);
  if (loc.city)       dataRow('City',        loc.city,        rowIdx++);
  if (loc.postalCode) dataRow('Postal Code', loc.postalCode,  rowIdx++);
  if (loc.timezone)   dataRow('Timezone',    loc.timezone,    rowIdx++);
  if (loc.lat != null && loc.lng != null)
    dataRow('Coordinates', `${loc.lat}, ${loc.lng}`, rowIdx++);

  y += 6;

  // ═══════════════════════════════════════════════════════════════════════════
  //  SECTION 2 — NETWORK INFORMATION
  // ═══════════════════════════════════════════════════════════════════════════
  sectionHeader('NETWORK INFORMATION', 'Internet service provider and routing details');

  rowIdx = 0;
  if (net.isp)          dataRow('Internet Service Provider', net.isp,          rowIdx++);
  if (net.organization) dataRow('Organization',              net.organization, rowIdx++);
  if (net.asn)          dataRow('ASN',                      net.asn,          rowIdx++);

  const rdns = data.reverseHostnames?.length > 0
    ? data.reverseHostnames.join(', ')
    : 'N/A';
  dataRow('Reverse DNS', rdns, rowIdx++);

  y += 6;

  // ═══════════════════════════════════════════════════════════════════════════
  //  SECTION 3 — RISK ANALYSIS
  // ═══════════════════════════════════════════════════════════════════════════
  sectionHeader('RISK & THREAT ANALYSIS', 'Automated detection of anonymization and abuse signals');

  rowIdx = 0;
  threatRow('Proxy Detection',         threat.proxy   ? 'Detected'       : 'Not Detected',   !!threat.proxy,   rowIdx++);
  threatRow('VPN Detection',           threat.vpn     ? 'Likely VPN'     : 'Not Detected',   !!threat.vpn,     rowIdx++);
  threatRow('TOR Exit Node',           threat.tor     ? 'Detected'       : 'Not Detected',   !!threat.tor,     rowIdx++);
  threatRow('Hosting / Datacenter IP', threat.hosting ? 'Datacenter IP'  : 'Non-Hosting',    !!threat.hosting, rowIdx++);
  threatRow('IP Reputation',           threat.reputation || 'Unknown',                        !!threat.blacklisted, rowIdx++);
  threatRow('Abuse Report Count',      String(threat.abuseReports ?? 0),                     (threat.abuseScore || 0) > 25, rowIdx++);

  // Risk factors
  if (data.riskFactors?.length > 0) {
    y += 4;
    font(7.5, 'bold', C.textSecondary);
    txt('DETECTED RISK FACTORS', ML + 4, y);
    y += 5;
    tagChips(data.riskFactors);
  } else {
    y += 6;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  //  SECTION 4 — AI INTELLIGENCE SUMMARY  (if available)
  // ═══════════════════════════════════════════════════════════════════════════
  const summary = ai.summary || data.summary || '';
  if (summary) {
    guard(30);
    sectionHeader('AI INTELLIGENCE SUMMARY', 'Machine-generated analysis powered by large language models');

    // Summary box
    const summaryBoxY = y;
    const summaryLines = pdf.splitTextToSize(summary, CW - 12);
    const summaryBoxH  = summaryLines.length * 5.2 + 10;

    rgb(C.sectionBg);
    pdf.roundedRect(ML, summaryBoxY, CW, summaryBoxH, 3, 3, 'F');
    lineH(C.borderLight, 0.3);
    pdf.roundedRect(ML, summaryBoxY, CW, summaryBoxH, 3, 3, 'S');

    // Left accent bar inside box
    rgb(C.accent);
    pdf.roundedRect(ML, summaryBoxY, 3, summaryBoxH, 1.5, 1.5, 'F');

    font(8.5, 'normal', C.textPrimary);
    y = summaryBoxY + 7;
    summaryLines.forEach((line) => {
      guard(6);
      txt(line, ML + 8, y);
      y += 5.2;
    });
    y = summaryBoxY + summaryBoxH + 8;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  //  SECTION 5 — REPORT METADATA  (last section, compact)
  // ═══════════════════════════════════════════════════════════════════════════
  guard(30);
  sectionHeader('REPORT METADATA');

  rowIdx = 0;
  dataRow('Queried IP / Domain', ip, rowIdx++);
  dataRow('Report Generated',    generated, rowIdx++);
  dataRow('Risk Level',          `${riskLevel} (Score: ${riskScore}/100)`, rowIdx++);
  dataRow('Report Version',      '2.0', rowIdx++);

  // ─── Finalize: footers on all pages ────────────────────────────────────────
  drawFooters();

  pdf.save(`ip-report-${ip}.pdf`);
};
