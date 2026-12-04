const mongoose = require("mongoose");

// One chat message (v3, Client only). The web polls GET .../messages?after=<lastId>, so ids are the cursor.
const chatMessageSchema = new mongoose.Schema(
  {
    conversationId: { type: mongoose.Schema.Types.ObjectId, ref: "Conversation", required: true },
    senderUserId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    senderRole: { type: String, enum: ["patient", "provider", "system"], required: true },
    body: { type: String, required: true, trim: true, minlength: 1, maxlength: 2000 }
  },
  { timestamps: true }
);

chatMessageSchema.index({ conversationId: 1, _id: 1 });

module.exports = mongoose.model("ChatMessage", chatMessageSchema, "chatmessages");
