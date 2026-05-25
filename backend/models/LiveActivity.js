const mongoose = require('mongoose');

const liveActivitySchema = new mongoose.Schema(
  {
    query: { type: String, required: true },
    queryType: { type: String, enum: ['ip', 'domain'], default: 'ip' },
    ip: String,
    riskLevel: String,
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    countryCode: String,
  },
  { timestamps: true }
);

liveActivitySchema.index({ createdAt: -1 });

module.exports = mongoose.model('LiveActivity', liveActivitySchema);
