// One file a provider attached to an application (national ID, license ...). Each document is reviewed on its own.
// The file itself lives in external storage; we only keep its URL. Fields follow SCHEMA.md.

const mongoose = require('mongoose');
const { DOCUMENT_STATUSES } = require('../utils/constants');

const providerDocumentSchema = new mongoose.Schema(
  {
    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ProviderApplication',
      required: true,
      index: true,
    },
    providerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ProviderProfile',
      required: true,
      index: true,
    },
    documentType: { type: String, required: true, trim: true }, // e.g. national_id, medical_license
    fileUrl: { type: String, required: true },
    fileName: { type: String, required: true },
    status: {
      type: String,
      enum: { values: DOCUMENT_STATUSES, message: 'Invalid document status' },
      required: true,
      default: 'pending',
    },
    rejectionReason: { type: String, trim: true, maxlength: 500, default: null },
    reviewedAt: { type: Date, default: null },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff', default: null },
  },
  { timestamps: true, toJSON: { versionKey: false } }
);

// SCHEMA.md: rejectionReason is filled only when the document is rejected
providerDocumentSchema.pre('validate', function () {
  if (this.status !== 'rejected' && this.rejectionReason) {
    this.invalidate('rejectionReason', 'rejectionReason is only allowed when the status is rejected');
  }
});

module.exports = mongoose.model('ProviderDocument', providerDocumentSchema, 'providerdocuments');
