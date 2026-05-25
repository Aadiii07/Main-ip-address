const mongoose = require('mongoose');

const threatLogSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    ip: { type: String, required: true, index: true },
    riskLevel: String,
    riskScore: Number,
    threatData: mongoose.Schema.Types.Mixed,
    aiSummary: String,
  },
  { timestamps: true }
);

module.exports = mongoose.model('ThreatLog', threatLogSchema);
