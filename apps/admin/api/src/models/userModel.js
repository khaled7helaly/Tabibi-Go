// Client-side user account (patient or provider). The Client API creates and owns these documents;
// the Admin API only reads them to show who sent a provider application. Fields follow SCHEMA.md.

const mongoose = require('mongoose');
const { CLIENT_ROLES } = require('../utils/constants');

const userSchema = new mongoose.Schema(
  {
    role: { type: String, enum: CLIENT_ROLES, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: String,
    passwordHash: { type: String, select: false }, // never sent to the admin panel
    googleId: { type: String, select: false },
    emailVerified: { type: Boolean, required: true, default: false },
    phoneVerified: { type: Boolean, required: true, default: false },
    isActive: { type: Boolean, required: true, default: true },
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        delete ret.passwordHash;
        delete ret.googleId;
        delete ret.__v;
        return ret;
      },
    },
  }
);

module.exports = mongoose.model('User', userSchema, 'users');
