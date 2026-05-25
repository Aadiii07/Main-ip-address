const SavedReport = require('../models/SavedReport');
const { generateReportPdf } = require('../services/pdf.service');
const { success, fail } = require('../utils/apiResponse');
const { isDbReady } = require('../config/db');
const { logAudit } = require('../middleware/audit.middleware');

const saveReport = async (req, res) => {
  if (!isDbReady()) return fail(res, 'Database not available', 503);

  const { title, query, reportData, aiSummary, riskLevel, isFavorite } = req.body;
  if (!query || !reportData) return fail(res, 'query and reportData required', 400);

  const report = await SavedReport.create({
    userId: req.user._id,
    title: title || `Report: ${query}`,
    query,
    reportData,
    aiSummary,
    riskLevel,
    isFavorite: Boolean(isFavorite),
  });

  await logAudit({
    action: 'report.save',
    resource: query,
    userId: req.user._id,
    status: 'success',
  });

  return success(res, { report }, 201);
};

const getReports = async (req, res) => {
  if (!isDbReady()) return fail(res, 'Database not available', 503);

  const reports = await SavedReport.find({ userId: req.user._id })
    .sort({ createdAt: -1 })
    .limit(100);

  return success(res, { reports });
};

const getReport = async (req, res) => {
  if (!isDbReady()) return fail(res, 'Database not available', 503);

  const report = await SavedReport.findOne({
    _id: req.params.id,
    userId: req.user._id,
  });

  if (!report) return fail(res, 'Report not found', 404);
  return success(res, { report });
};

const deleteReport = async (req, res) => {
  if (!isDbReady()) return fail(res, 'Database not available', 503);

  await SavedReport.deleteOne({ _id: req.params.id, userId: req.user._id });
  return success(res, { message: 'Report deleted' });
};

const exportPdf = async (req, res) => {
  try {
    const reportData = req.body.reportData || req.body;
    if (!reportData?.ip && !reportData?.query) {
      return fail(res, 'Report data required', 400);
    }

    const buffer = await generateReportPdf(reportData);

    await logAudit({
      action: 'report.export.pdf',
      resource: reportData.ip || reportData.query,
      userId: req.user?._id,
      status: 'success',
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="ip-report-${reportData.ip || 'analysis'}.pdf"`
    );
    return res.send(buffer);
  } catch (error) {
    return fail(res, error.message || 'PDF generation failed', 500);
  }
};

module.exports = { saveReport, getReports, getReport, deleteReport, exportPdf };
