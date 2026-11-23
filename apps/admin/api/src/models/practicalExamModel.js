// A practical exam scheduled by an admin to test a provider's hands-on skills (online or offline).
// status tracks the exam itself (scheduled, completed ...); result tracks the outcome (pending, passed, failed).

const mongoose = require('mongoose');
const { ASSESSMENT_TYPES, ASSESSMENT_STATUSES, ASSESSMENT_RESULTS } = require('../utils/constants');

const practicalExamSchema = new mongoose.Schema(
  {
    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ProviderApplication',
      required: true,
      index: true,
    },
    examType: {
      type: String,
      enum: { values: ASSESSMENT_TYPES, message: 'examType must be online or offline' },
      required: true,
    },
    scheduledAt: { type: Date, required: true },
    meetingUrl: { type: String, trim: true }, // for online exams
    location: { type: String, trim: true, maxlength: 300 }, // for offline exams
    description: { type: String, trim: true, maxlength: 1000 },
    status: {
      type: String,
      enum: { values: ASSESSMENT_STATUSES, message: 'Invalid exam status' },
      required: true,
      default: 'scheduled',
    },
    notes: { type: String, trim: true, maxlength: 2000 },
    result: {
      type: String,
      enum: { values: ASSESSMENT_RESULTS, message: 'Invalid exam result' },
      required: true,
      default: 'pending',
    },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff', default: null },
  },
  { timestamps: true, toJSON: { versionKey: false } }
);

// Online needs a meeting link, offline needs a place
practicalExamSchema.pre('validate', function () {
  if (this.examType === 'online' && !this.meetingUrl) {
    this.invalidate('meetingUrl', 'meetingUrl is required for an online exam');
  }
  if (this.examType === 'offline' && !this.location) {
    this.invalidate('location', 'location is required for an offline exam');
  }
});

module.exports = mongoose.model('PracticalExam', practicalExamSchema, 'practicalexams');
