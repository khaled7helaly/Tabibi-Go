// READ-ONLY mirror of the Admin-owned `practicalexams` collection (SCHEMA.md 4.9).
//
// The Admin API creates and manages these documents; the Client API only reads them so a provider can
// see when their exam is scheduled and what the examiner recorded. There is deliberately NO write path
// and no pre-save hook here.
//
// `notes` (staff only) and `reviewedBy` (an Admin Staff id) are NOT declared, so Mongoose can never
// load or return them from this API.
//
// The field names, enums and indexes must stay identical to
// apps/admin/api/src/models/practicalExamModel.js.

const mongoose = require("mongoose");

// Copied verbatim from the Admin API's constants/schema.js (shared by interviews and practical exams).
const ASSESSMENT_TYPES = ["online", "offline"];
const ASSESSMENT_STATUSES = ["scheduled", "completed", "cancelled", "rescheduled"];
const ASSESSMENT_RESULTS = ["pending", "passed", "failed"];

const practicalExamSchema = new mongoose.Schema(
  {
    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ProviderApplication",
      required: true
    },
    // Set when the exam belongs to ONE service (Step 14); empty for the exam of the whole application.
    serviceAccessId: { type: mongoose.Schema.Types.ObjectId, ref: "ProviderServiceAccess" },
    // One line per thing the examiner checks; `passed` stays null until the examiner marks it.
    checklist: {
      type: [{ _id: false, item: { type: String, required: true }, passed: { type: Boolean, default: null } }],
      default: undefined
    },
    examType: { type: String, enum: ASSESSMENT_TYPES, required: true },
    scheduledAt: { type: Date, required: true },
    meetingUrl: { type: String, trim: true }, // present when the exam is online
    location: { type: String, trim: true }, // present when the exam is offline
    description: { type: String, trim: true },
    status: { type: String, enum: ASSESSMENT_STATUSES, required: true, default: "scheduled" },
    result: { type: String, enum: ASSESSMENT_RESULTS, required: true, default: "pending" }
  },
  { timestamps: true, toJSON: { versionKey: false } }
);

practicalExamSchema.index({ applicationId: 1 });
practicalExamSchema.index({ serviceAccessId: 1 });

module.exports = mongoose.model("PracticalExam", practicalExamSchema, "practicalexams");
