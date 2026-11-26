// A practical exam (SCHEMA.md 4.9). Without serviceAccessId it is an exam of the whole application (Step 7, the
// result is recorded by hand). With serviceAccessId it is the exam of ONE service (Step 14): its checklist is
// copied from the catalog and the result is computed from it, never typed. Admin writes it, Client only reads it.

const mongoose = require('mongoose');
const { ASSESSMENT_TYPES, ASSESSMENT_STATUSES, ASSESSMENT_RESULTS } = require('../constants');

const practicalExamSchema = new mongoose.Schema(
  {
    applicationId: { type: mongoose.Schema.Types.ObjectId, ref: 'ProviderApplication', required: true },
    serviceAccessId: { type: mongoose.Schema.Types.ObjectId, ref: 'ProviderServiceAccess' },
    // One line per thing the examiner checks; passed stays empty (null) until the examiner marks it
    checklist: {
      type: [{ _id: false, item: { type: String, required: true }, passed: { type: Boolean, default: null } }],
      default: undefined,
    },
    examType: {
      type: String,
      enum: { values: ASSESSMENT_TYPES, message: 'examType must be online or offline' },
      required: true,
    },
    scheduledAt: { type: Date, required: true },
    meetingUrl: { type: String, trim: true }, // https link, required when online
    location: { type: String, trim: true, minlength: 3, maxlength: 300 }, // required when offline
    description: { type: String, trim: true, maxlength: 1000 },
    status: {
      type: String,
      enum: { values: ASSESSMENT_STATUSES, message: 'Invalid exam status' },
      required: true,
      default: 'scheduled',
    },
    result: {
      type: String,
      enum: { values: ASSESSMENT_RESULTS, message: 'Invalid exam result' },
      required: true,
      default: 'pending',
    },
    notes: { type: String, trim: true, maxlength: 2000 }, // staff only
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff' },
  },
  { timestamps: true, toJSON: { versionKey: false } }
);

practicalExamSchema.index({ applicationId: 1 });
practicalExamSchema.index({ serviceAccessId: 1 });
practicalExamSchema.index({ status: 1, scheduledAt: 1 });

practicalExamSchema.pre('validate', function () {
  // Online needs a meeting link, offline needs a place
  if (this.examType === 'online' && !this.meetingUrl) {
    this.invalidate('meetingUrl', 'meetingUrl is required for an online exam');
  }
  if (this.examType === 'offline' && !this.location) {
    this.invalidate('location', 'location is required for an offline exam');
  }
  // The exam of a service always has a checklist
  if (this.serviceAccessId && !(this.checklist && this.checklist.length > 0)) {
    this.invalidate('checklist', 'checklist needs at least one item for the exam of a service');
  }
});

module.exports = mongoose.model('PracticalExam', practicalExamSchema, 'practicalexams');
