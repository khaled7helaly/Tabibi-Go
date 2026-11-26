// One file a provider attached to an application (SCHEMA.md 4.7). Each document is reviewed on its own.
// A rejected document does not change the application: the provider uploads a NEW row of the same type,
// and the old rejected rows stay as history. The file itself lives outside the database (fileUrl is opaque).

const mongoose = require('mongoose');
const { DOCUMENT_TYPES, DOCUMENT_STATUSES } = require('../constants');

const providerDocumentSchema = new mongoose.Schema(
  {
    applicationId: { type: mongoose.Schema.Types.ObjectId, ref: 'ProviderApplication', required: true },
    providerId: { type: mongoose.Schema.Types.ObjectId, ref: 'ProviderProfile', required: true },
    documentType: {
      type: String,
      enum: { values: DOCUMENT_TYPES, message: 'Invalid document type' },
      required: true,
    },
    fileUrl: { type: String, required: true }, // opaque, never logged
    fileName: { type: String, required: true },
    status: {
      type: String,
      enum: { values: DOCUMENT_STATUSES, message: 'Invalid document status' },
      required: true,
      default: 'pending',
    },
    rejectionReason: { type: String, trim: true, maxlength: 500 },
    reviewedAt: Date,
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Staff' },
  },
  { timestamps: true, toJSON: { versionKey: false } }
);

providerDocumentSchema.index({ applicationId: 1, documentType: 1 });
providerDocumentSchema.index({ providerId: 1 });

// SCHEMA.md: rejectionReason (5 to 500 characters) is required when rejected and forbidden otherwise
providerDocumentSchema.pre('validate', function () {
  if (this.status === 'rejected' && !(this.rejectionReason && this.rejectionReason.length >= 5)) {
    this.invalidate('rejectionReason', 'rejectionReason (5 to 500 characters) is required when the status is rejected');
  }
  if (this.status !== 'rejected' && this.rejectionReason) {
    this.invalidate('rejectionReason', 'rejectionReason is only allowed when the status is rejected');
  }
});

module.exports = mongoose.model('ProviderDocument', providerDocumentSchema, 'providerdocuments');
