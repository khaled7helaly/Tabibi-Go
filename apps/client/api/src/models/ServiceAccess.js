const mongoose = require("mongoose");

const serviceAccessSchema = new mongoose.Schema(
  {
    providerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ProviderProfile",
      required: true,
      index: true
    },
    providerUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    catalogId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ServiceCatalog",
      required: true,
      index: true
    },
    status: {
      type: String,
      enum: ["not_requested", "requested", "in_assessment", "approved", "rejected", "revoked"],
      default: "requested",
      index: true
    },
    decisionReason: {
      type: String,
      trim: true,
      default: null
    },
    revokeReason: {
      type: String,
      trim: true,
      default: null
    },
    rejectionCooldownUntil: {
      type: Date,
      default: null
    },
    decidedAt: {
      type: Date,
      default: null
    },
    decidedByAdminId: {
      type: String,
      default: null
    },

    // Shared-contract fields (SCHEMA.md 4.12, docs/database/DATABASE_ARCHITECTURE.md). The Admin API declares
    // these on the same "providerserviceaccesses" collection: it requires requestedAt on every row and writes
    // the review/revocation trail here. They are declared on this side too, otherwise a Client save() of a row the
    // admin already reviewed would strip them (Mongoose drops paths it does not know).
    requestedAt: {
      type: Date,
      default: null
    },
    reviewedAt: {
      type: Date,
      default: null
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      default: null
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: null
    },
    revokedAt: {
      type: Date,
      default: null
    },
    revokedBy: {
      type: mongoose.Schema.Types.ObjectId,
      default: null
    },
    revocationReason: {
      type: String,
      trim: true,
      default: null
    }
  },
  {
    timestamps: true
  }
);

serviceAccessSchema.index({ providerId: 1, catalogId: 1 }, { unique: true });

const ServiceAccess = mongoose.model(
  "ServiceAccess",
  serviceAccessSchema,
  "providerserviceaccesses"
);

module.exports = ServiceAccess;
