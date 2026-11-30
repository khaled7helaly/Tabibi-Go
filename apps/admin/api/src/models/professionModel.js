// Professions (SCHEMA.md 4.10): reference data such as physiotherapist and nurse. Created by the owner or a
// super-admin (or by seed:professions). The Client API only reads it. requiredDocumentTypes is the list of documents
// a provider of this profession must upload before the application can be approved (Step 10).

const mongoose = require('mongoose');
const { DOCUMENT_TYPES } = require('../constants');

const professionSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      match: [/^[a-z0-9_]{3,30}$/, 'code is 3 to 30 lowercase letters, digits or underscores'],
    }, // never changes
    nameAr: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
    nameEn: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
    requiredDocumentTypes: {
      type: [{ type: String, enum: { values: DOCUMENT_TYPES, message: 'Invalid document type' } }],
      required: true,
      validate: {
        validator: (list) =>
          list.length >= 1 && list.length <= 9 && new Set(list).size === list.length && list.includes('national_id'),
        message: 'requiredDocumentTypes needs 1 to 9 different types, including national_id',
      },
    },
    isActive: { type: Boolean, required: true, default: true }, // inactive = hidden from new sign-ups
  },
  { timestamps: true, toJSON: { versionKey: false } }
);

// "Unique when set": the Client API seeds the first professions in the same collection and does not always know a
// code, so a plain non-partial unique index would reject the second such document.
professionSchema.index({ code: 1 }, { unique: true, partialFilterExpression: { code: { $type: 'string' } } });

module.exports = mongoose.model('Profession', professionSchema, 'professions');
