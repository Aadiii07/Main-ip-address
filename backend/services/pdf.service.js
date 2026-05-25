const PDFDocument = require('pdfkit');
const { toPublicReport } = require('../utils/sanitizeResponse');

const BRAND = '#2563eb';
const BRAND_DARK = '#1d4ed8';
const SLATE_800 = '#1e293b';
const SLATE_600 = '#475569';
const SLATE_500 = '#64748b';
const CARD_BG = '#f8fafc';
const PAGE_BG = '#f1f5f9';

const riskColors = {
  low: '#16a34a',
  medium: '#d97706',
  high: '#dc2626',
  critical: '#991b1b',
};

const riskColor = (level) => {
  const key = String(level || 'low').toLowerCase();
  if (key.includes('crit')) return riskColors.critical;
  if (key.includes('high')) return riskColors.high;
  if (key.includes('med')) return riskColors.medium;
  return riskColors.low;
};

const drawCard = (doc, y, height) => {
  doc.save();
  doc.roundedRect(40, y, doc.page.width - 80, height, 10).fill(CARD_BG);
  doc.restore();
};

const sectionTitle = (doc, title, y) => {
  doc.save();
  doc.roundedRect(52, y, 6, 18, 2).fill(BRAND);
  doc.fillColor(SLATE_800).fontSize(13).font('Helvetica-Bold').text(title, 66, y + 2);
  doc.restore();
  return y + 28;
};

const row = (doc, label, value, y) => {
  doc.fillColor(SLATE_500).fontSize(9).font('Helvetica').text(label, 56, y, { width: 110 });
  doc.fillColor(SLATE_800).fontSize(10).font('Helvetica').text(String(value ?? 'N/A'), 170, y, {
    width: doc.page.width - 210,
  });
  return y + 18;
};

const generateReportPdf = (report) =>
  new Promise((resolve, reject) => {
    try {
      const r = toPublicReport(report?.reportData || report);
      const doc = new PDFDocument({ margin: 0, size: 'A4' });
      const chunks = [];

      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      doc.rect(0, 0, doc.page.width, doc.page.height).fill(PAGE_BG);

      doc.save();
      doc.rect(0, 0, doc.page.width, 88).fill(BRAND);
      doc.fillColor('#ffffff').fontSize(22).font('Helvetica-Bold').text('IP Intelligence Report', 40, 28);
      doc.fontSize(10).font('Helvetica').text('Network & threat analysis dashboard export', 40, 58);
      doc.restore();

      let y = 108;

      drawCard(doc, y, 52);
      doc.fillColor(SLATE_500).fontSize(9).font('Helvetica').text('TARGET IP', 56, y + 14);
      doc.fillColor(BRAND_DARK).fontSize(20).font('Helvetica-Bold').text(r.ip || 'N/A', 56, y + 28);

      const badge = String(r.riskLevel || 'Unknown');
      const badgeW = doc.widthOfString(badge) + 24;
      doc.save();
      doc.roundedRect(doc.page.width - 40 - badgeW, y + 16, badgeW, 24, 12).fill(riskColor(badge));
      doc.fillColor('#ffffff').fontSize(10).font('Helvetica-Bold').text(badge, doc.page.width - 40 - badgeW + 12, y + 23);
      doc.restore();

      y += 68;

      drawCard(doc, y, 108);
      y = sectionTitle(doc, 'Location', y + 14);
      y = row(doc, 'Country', r.country, y);
      y = row(doc, 'Region', r.region, y);
      y = row(doc, 'City', r.city, y);
      y = row(doc, 'Timezone', r.timezone, y);

      y += 14;
      drawCard(doc, y, 72);
      y = sectionTitle(doc, 'Network', y + 14);
      y = row(doc, 'ISP', r.isp, y);
      row(doc, 'Organization', r.organization, y);

      y += 86;
      drawCard(doc, y, 88);
      y = sectionTitle(doc, 'Risk Analysis', y + 14);
      y = row(doc, 'Threat Score', `${r.threatScore ?? 0} / 100`, y);
      y = row(doc, 'VPN', r.vpn, y);
      y = row(doc, 'Proxy', r.proxy, y);
      row(doc, 'Tor', r.tor, y);

      y += 102;
      const summary = r.summary || r.aiSummary;
      if (summary) {
        const summaryH = Math.min(160, doc.heightOfString(summary, { width: doc.page.width - 112 }) + 48);
        drawCard(doc, y, summaryH);
        y = sectionTitle(doc, 'AI Summary', y + 14);
        doc.fillColor(SLATE_600).fontSize(10).font('Helvetica').text(summary, 56, y, {
          width: doc.page.width - 112,
          lineGap: 4,
          align: 'left',
        });
      }

      doc.fillColor(SLATE_500).fontSize(8).text(
        'IP Address Finder · Confidential network intelligence summary',
        40,
        doc.page.height - 36,
        { align: 'center', width: doc.page.width - 80 }
      );

      doc.end();
    } catch (err) {
      reject(err);
    }
  });

module.exports = { generateReportPdf };
