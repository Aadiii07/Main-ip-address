const mongoose = require('mongoose');

const chatHistorySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    sessionId: { type: String, index: true },
    role: { type: String, enum: ['user', 'model'], required: true },
    content: { type: String, required: true },
    provider: String,
    model: String,
    fallback: { type: Boolean, default: false },
    contextIp: String,
  },
  { timestamps: true }
);

chatHistorySchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('ChatHistory', chatHistorySchema);
