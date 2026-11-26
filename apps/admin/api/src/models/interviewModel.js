// The interview of a provider application (SCHEMA.md 4.8), online or offline. Created and managed by the Admin API;
// the Client API only reads it, and must never return `notes` (staff only).
// status tracks the meeting (scheduled, completed ...); result tracks the outcome (pending, passed, failed).

const mongoose = require('mongoose');
const { ASSESSMENT_TYPES, ASSESSMENT_STATUSES, ASSESSMENT_RESULTS } = require('../constants');

const interviewSchema = new mongoose.Schema(
  {
    applicationId: { type: mongoose.Schema.Types.ObjectId, ref: 'ProviderApplication', required: true },
    interviewType: {
      type: String,
      enum: { values: ASSESSMENT_TYPES, message: 'interviewType must be online or offline' },
      required: true,
    },
    scheduledAt: { type: Date, required: true },
    meetingUrl: { type: String, trim: true }, // https link, required when online
    location: { type: String, trim: true, minlength: 3, maxlength: 300 }, // required when offline
    description: { type: String, trim: true, maxlength: 1000 },
    status: {
      type: String,
      enum: { values: ASSESSMENT_STATUSES, message: 'Invalid interview status' },
      required: true,
      default: 'scheduled',
    },
    result: {
      type: String,
      enum: { values: ASSESSMENT_RESULTS, message: 'Invalid interview result' },
      required: true,
      default: 'pending', // set once, only when completed
    },
    notes: { type: String, trim: true, maxlength: 2000 }, // staff only
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff' }, // the last staff who changed it
  },
  { timestamps: true, toJSON: { versionKey: false } }
);

interviewSchema.index({ applicationId: 1 });
interviewSchema.index({ status: 1, scheduledAt: 1 });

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
