
const mongoose = require("mongoose");

const professionSchema = new mongoose.Schema(
  {
    // Client-side label, kept for the existing provider screens and API responses.
    name: {
      type: String,
      required: true,
      trim: true
    },

    description: {
      type: String,
      trim: true
    },

    isActive: {
      type: Boolean,
      default: true
    },

    // Shared-contract fields (SCHEMA.md 4.10, docs/database/DATABASE_ARCHITECTURE.md): the Admin API owns the
    // profession list and shows code/nameAr/nameEn plus the documents a provider of this profession must upload.
    // The Client fills them when it seeds the two starter professions, so the admin screens show real data.
    code: {
      type: String,
      trim: true,
      lowercase: true
    },
    nameAr: {
      type: String,
      trim: true
    },
    nameEn: {
      type: String,
      trim: true
    },
    requiredDocumentTypes: {
      type: [String],
      default: ["national_id", "license"]
    }
  },
  {
    timestamps: true
  }
);

// "Unique when set": a profession created by the Admin API has no `name`, one created by the Client seed has no
// `code`; a plain non-partial unique index would reject the second such document.
professionSchema.index({ name: 1 }, { unique: true, partialFilterExpression: { name: { $type: "string" } } });
professionSchema.index({ code: 1 }, { unique: true, partialFilterExpression: { code: { $type: "string" } } });

const Profession = mongoose.model(
  "Profession",
  professionSchema,
  "professions"
);

module.exports = Profession;
