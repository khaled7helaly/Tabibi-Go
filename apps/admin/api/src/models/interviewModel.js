// An interview scheduled by an admin for a provider application (online or offline).
// status tracks the meeting itself (scheduled, completed ...); result tracks the outcome (pending, passed, failed).

const mongoose = require('mongoose');
const { ASSESSMENT_TYPES, ASSESSMENT_STATUSES, ASSESSMENT_RESULTS } = require('../utils/constants');

const interviewSchema = new mongoose.Schema(
  {
    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ProviderApplication',
      required: true,
      index: true,
    },
    interviewType: {
      type: String,
      enum: { values: ASSESSMENT_TYPES, message: 'interviewType must be online or offline' },
      required: true,
    },
    scheduledAt: { type: Date, required: true },
    meetingUrl: { type: String, trim: true }, // for online interviews
    location: { type: String, trim: true, maxlength: 300 }, // for offline interviews
    description: { type: String, trim: true, maxlength: 1000 },
    status: {
      type: String,
      enum: { values: ASSESSMENT_STATUSES, message: 'Invalid interview status' },
      required: true,
      default: 'scheduled',
    },
    notes: { type: String, trim: true, maxlength: 2000 },
    result: {
      type: String,
      enum: { values: ASSESSMENT_RESULTS, message: 'Invalid interview result' },
      required: true,
      default: 'pending',
    },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff', default: null },
  },
  { timestamps: true, toJSON: { versionKey: false } }
);

// Online needs a meeting link, offline needs a place
interviewSchema.pre('validate', function () {
  if (this.interviewType === 'online' && !this.meetingUrl) {
    this.invalidate('meetingUrl', 'meetingUrl is required for an online interview');
  }
  if (this.interviewType === 'offline' && !this.location) {
    this.invalidate('location', 'location is required for an offline interview');
  }
});

module.exports = mongoose.model('Interview', interviewSchema, 'interviews');
