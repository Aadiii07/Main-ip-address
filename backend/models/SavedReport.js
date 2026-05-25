const mongoose = require('mongoose');

const savedReportSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true },
    query: { type: String, required: true },
    reportData: { type: mongoose.Schema.Types.Mixed, required: true },
    aiSummary: String,
    riskLevel: String,
    isFavorite: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('SavedReport', savedReportSchema);
