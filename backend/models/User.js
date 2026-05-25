const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const SALT_ROUNDS = 12;

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 8, select: false },
    favorites: [{ type: String }],
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    preferences: {
      theme: { type: String, enum: ['light', 'dark', 'system'], default: 'system' },
      voiceEnabled: { type: Boolean, default: true },
      aiProvider: { type: String, enum: ['groq', 'gemini', 'openai'], default: 'groq' },
      aiModel: { type: String, default: 'llama-3.3-70b-versatile' },
    },
    searchCount: { type: Number, default: 0 },
    lastLoginAt: Date,
  },
  { timestamps: true }
);

/**
 * FIX: Mongoose 9 save middleware — do NOT use next().
 * Hooks receive no next callback; returning a Promise is required.
 * Calling next() throws: TypeError: next is not a function
 */
userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) {
    return;
  }
  this.password = await bcrypt.hash(this.password, SALT_ROUNDS);
});

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

module.exports = mongoose.model('User', userSchema);
