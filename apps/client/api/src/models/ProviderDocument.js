// Client-side writer for the SHARED `providerdocuments` collection (SCHEMA.md 4.7).
//
// Contract: the Client API CREATES these rows (one per uploaded document of a provider application);
// the Admin API only decides them (`status`, `rejectionReason`, `reviewedAt`, `reviewedBy`). The field
// names, enums and indexes below are the contract and must stay identical to
// apps/admin/api/src/models/providerDocumentModel.js.
//
// Idempotency / provenance: the bridge (services/providerDocument.service.js) writes each shared row with
// `_id` = the Client `User_Documents` `_id` of the version it came from. One Client version therefore maps
// to exactly one shared row, and a retry is a no-op instead of a duplicate - with no extra field added to
// the shared contract.
//
// The Admin-only review fields are declared (so a Client read can show them) but no Client code ever writes
// them: the bridge only inserts, and only the fields the Client is allowed to set.

const mongoose = require("mongoose");

// Shared enums (SCHEMA.md section 3) - copied verbatim from the Admin API's constants/schema.js.
const DOCUMENT_TYPES = [
  "national_id",
  "degree",
  "internship",
  "license",
  "syndicate_card",
  "bls",
  "experience",
  "certificate",
  "other"
];
const DOCUMENT_STATUSES = ["pending", "approved", "rejected"];

const providerDocumentSchema = new mongoose.Schema(
  {
    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ProviderApplication",
      required: true
    },
    providerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ProviderProfile",
      required: true
    },
    documentType: { type: String, enum: DOCUMENT_TYPES, required: true },
    fileUrl: { type: String, required: true, trim: true }, // opaque, never logged
    fileName: { type: String, required: true, trim: true },
    status: { type: String, enum: DOCUMENT_STATUSES, required: true, default: "pending" },
    rejectionReason: { type: String, trim: true, maxlength: 500, default: null },
    reviewedAt: { type: Date, default: null },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, default: null } // an Admin staff id; never written here
  },
  { timestamps: true }
);

// Same indexes as the Admin API on the shared "providerdocuments" collection (SCHEMA.md 4.7).
providerDocumentSchema.index({ applicationId: 1, documentType: 1 });
providerDocumentSchema.index({ providerId: 1 });

module.exports = mongoose.model("ProviderDocument", providerDocumentSchema, "providerdocuments");
