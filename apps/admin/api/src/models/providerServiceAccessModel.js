// A provider's request to offer one catalog service, and its review (SCHEMA.md 4.12, state machine 5.4).
// The Client API creates it (requested) and re-requests it 30 days after a rejection or revocation; the Admin API
// schedules the practical exam, approves, rejects and revokes. One row per provider and catalog item.

const mongoose = require('mongoose');
const { ACCESS_STATUSES } = require('../constants');

const providerServiceAccessSchema = new mongoose.Schema(
  {
    providerId: { type: mongoose.Schema.Types.ObjectId, ref: 'ProviderProfile', required: true },
    catalogId: { type: mongoose.Schema.Types.ObjectId, ref: 'ServiceCatalog', required: true },
    status: {
      type: String,
      enum: { values: ACCESS_STATUSES, message: 'Invalid service access status' },
      required: true,
      default: 'requested',
    },
    requestedAt: { type: Date, required: true }, // set on every (re-)request
    reviewedAt: Date, // approve or reject time
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff' },
    rejectionReason: { type: String, trim: true, maxlength: 500 },
    revokedAt: Date,
    revokedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff' },
    revocationReason: { type: String, trim: true, maxlength: 500 },
  },
  { timestamps: true, toJSON: { versionKey: false } }
);

providerServiceAccessSchema.index({ providerId: 1, catalogId: 1 }, { unique: true });
providerServiceAccessSchema.index({ status: 1, requestedAt: 1 });

// SCHEMA.md: each reason (5 to 500 characters) is required in its status and forbidden in any other
const reasonRule = (doc, field, status) => {
  const value = doc[field];
  if (doc.status === status && !(value && value.length >= 5)) {
    doc.invalidate(field, `${field} (5 to 500 characters) is required when the status is ${status}`);
  }
  if (doc.status !== status && value) doc.invalidate(field, `${field} is only allowed when the status is ${status}`);
};
providerServiceAccessSchema.pre('validate', function () {
  reasonRule(this, 'rejectionReason', 'rejected');
  reasonRule(this, 'revocationReason', 'revoked');
});

module.exports = mongoose.model('ProviderServiceAccess', providerServiceAccessSchema, 'providerserviceaccesses');
