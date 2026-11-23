// A provider's verification application. The provider submits it from the Client API, and admins review it here.
// Lifecycle: draft -> submitted -> under_review -> (interview_required) -> approved | rejected. Fields follow SCHEMA.md.

const mongoose = require('mongoose');
const { APPLICATION_STATUSES } = require('../utils/constants');

const providerApplicationSchema = new mongoose.Schema(
  {
    providerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ProviderProfile',
      required: true,
      index: true,
    },
    professionId: { type: mongoose.Schema.Types.ObjectId, required: true }, // no ref: professions are not built yet
    specializationIds: { type: [mongoose.Schema.Types.ObjectId], default: undefined },
    professionalInformation: mongoose.Schema.Types.Mixed,
    status: {
      type: String,
      enum: { values: APPLICATION_STATUSES, message: 'Invalid application status' },
      required: true,
      default: 'draft',
    },
    rejectionReason: { type: String, trim: true, maxlength: 500, default: null },
    submittedAt: { type: Date, default: null },
    reviewedAt: { type: Date, default: null },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff', default: null },
  },
  { timestamps: true, toJSON: { versionKey: false } }
);

// The admin list filters by status and sorts by submit date
providerApplicationSchema.index({ status: 1, submittedAt: 1 });

// SCHEMA.md: rejectionReason must be empty unless the application is rejected
providerApplicationSchema.pre('validate', function () {
  if (this.status !== 'rejected' && this.rejectionReason) {
    this.invalidate('rejectionReason', 'rejectionReason is only allowed when the status is rejected');
  }
});

module.exports = mongoose.model(
  'ProviderApplication',
  providerApplicationSchema,
  'providerapplications'
);
