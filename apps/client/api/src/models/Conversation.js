const mongoose = require("mongoose");

// In-app chat (v3, Client only): one conversation per confirmed booking, between its patient and its provider.
// It is created when the booking is created (offer accepted / direct request agreed). Unread counters are kept per
// side so the inbox needs no extra query.
const conversationSchema = new mongoose.Schema(
  {
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: "Booking", required: true },
    patientUserId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    providerUserId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: "PatientProfile" },
    providerId: { type: mongoose.Schema.Types.ObjectId, ref: "ProviderProfile" },
    catalogId: { type: mongoose.Schema.Types.ObjectId, ref: "ServiceCatalog" },
    lastMessage: {
      body: String,
      senderRole: { type: String, enum: ["patient", "provider", "system"] },
      at: Date
    },
    lastMessageAt: { type: Date, default: Date.now },
    unread: {
      patient: { type: Number, default: 0 },
      provider: { type: Number, default: 0 }
    }
  },
  { timestamps: true }
);

conversationSchema.index({ bookingId: 1 }, { unique: true });
conversationSchema.index({ patientUserId: 1, lastMessageAt: -1 });
conversationSchema.index({ providerUserId: 1, lastMessageAt: -1 });

module.exports = mongoose.model("Conversation", conversationSchema, "conversations");
