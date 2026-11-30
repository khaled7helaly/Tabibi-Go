// READ-ONLY mirror of the Admin-owned `interviews` collection (SCHEMA.md 4.8).
//
// The Admin API creates and manages these documents; the Client API only reads them so a provider can
// see when their interview is scheduled. There is deliberately NO write path and no pre-save hook here.
//
// `notes` (staff only) and `reviewedBy` (an Admin Staff id) are NOT declared, so Mongoose can never
// load or return them from this API - that is stricter than `select: false`, which only hides a field
// on queries and not on a freshly built document.
//
// The field names, enums and indexes must stay identical to
// apps/admin/api/src/models/interviewModel.js.

const mongoose = require("mongoose");

// Copied verbatim from the Admin API's constants/schema.js (shared by interviews and practical exams).
const ASSESSMENT_TYPES = ["online", "offline"];
const ASSESSMENT_STATUSES = ["scheduled", "completed", "cancelled", "rescheduled"];
const ASSESSMENT_RESULTS = ["pending", "passed", "failed"];

const interviewSchema = new mongoose.Schema(
  {
    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ProviderApplication",
      required: true
    },
    interviewType: { type: String, enum: ASSESSMENT_TYPES, required: true },
    scheduledAt: { type: Date, required: true },
    meetingUrl: { type: String, trim: true }, // present when the interview is online
    location: { type: String, trim: true }, // present when the interview is offline
    description: { type: String, trim: true },
    status: { type: String, enum: ASSESSMENT_STATUSES, required: true, default: "scheduled" },
    result: { type: String, enum: ASSESSMENT_RESULTS, required: true, default: "pending" }
  },
  { timestamps: true, toJSON: { versionKey: false } }
);

interviewSchema.index({ applicationId: 1 });

module.exports = mongoose.model("Interview", interviewSchema, "interviews");
