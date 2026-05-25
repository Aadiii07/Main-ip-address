const mongoose = require('mongoose');

const apiMetricSchema = new mongoose.Schema(
  {
    route: { type: String, required: true, index: true },
    method: { type: String, required: true },
    statusCode: { type: Number, required: true },
    durationMs: { type: Number, required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    queryTarget: String,
    cached: { type: Boolean, default: false },
  },
  { timestamps: true }
);

apiMetricSchema.index({ createdAt: -1 });

module.exports = mongoose.model('ApiMetric', apiMetricSchema);
