// In-app chat (v3): one conversation per confirmed booking, between its patient and its provider only.
// The web polls (no socket server): GET .../messages?after=<lastId> returns only the new messages, cheaply.
// Sending is closed when the booking is cancelled or rejected; the history stays readable.
const Conversation = require("../models/Conversation");
const ChatMessage = require("../models/ChatMessage");
const { Booking } = require("../models/Booking");
const PatientProfile = require("../models/PatientProfile");
const ProviderProfile = require("../models/ProviderProfile");
const ServiceCatalog = require("../models/ServiceCatalog");
const { httpError, isObjectId, readText } = require("../utils/httpError");

const CLOSED_BOOKING = ["cancelled", "provider_rejected"];
const roleOf = (conversation, userId) =>
  String(conversation.patientUserId) === String(userId) ? "patient" : String(conversation.providerUserId) === String(userId) ? "provider" : null;

// Creates the conversation of a booking (idempotent: the unique index on bookingId wins any race)
const ensureConversation = async (booking) => {
  const existing = await Conversation.findOne({ bookingId: booking._id }).lean();
  if (existing) return existing;
  try {
    const created = await Conversation.create({
      bookingId: booking._id,
      patientUserId: booking.patientUserId,
      providerUserId: booking.providerUserId,
      patientId: booking.patientId,
      providerId: booking.providerId,
      catalogId: booking.catalogId,
      lastMessage: { body: "تم تأكيد الحجز. تقدروا تتواصلوا هنا.", senderRole: "system", at: new Date() },
      lastMessageAt: new Date()
    });
    await ChatMessage.create({ conversationId: created._id, senderRole: "system", body: "تم تأكيد الحجز. تقدروا تتواصلوا هنا." });
    return created.toObject();
  } catch (error) {
    if (error.code === 11000) return Conversation.findOne({ bookingId: booking._id }).lean();
    throw error;
  }
};

const loadConversation = async (user, conversationId) => {
  if (!isObjectId(conversationId)) throw httpError(404, "Conversation not found.", "NOT_FOUND");
  const conversation = await Conversation.findById(conversationId).lean();
  const role = conversation && roleOf(conversation, user._id);
  if (!conversation || !role) throw httpError(404, "Conversation not found.", "NOT_FOUND");
  return { conversation, role };
};

// The other side's name and photo, and the booking's service and status
const shapeConversations = async (conversations, viewerRole) => {
  const [patients, providers, bookings] = await Promise.all([
    PatientProfile.find({ _id: { $in: conversations.map((c) => c.patientId).filter(Boolean) } }).select("fullName").lean(),
    ProviderProfile.find({ _id: { $in: conversations.map((c) => c.providerId).filter(Boolean) } }).select("fullName photoUrl").lean(),
    Booking.find({ _id: { $in: conversations.map((c) => c.bookingId) } }).select("status scheduledAt catalogId").lean()
  ]);
  const catalogs = await ServiceCatalog.find({ _id: { $in: bookings.map((b) => b.catalogId).filter(Boolean) } }).select("nameAr nameEn").lean();
  const byId = (list) => new Map(list.map((d) => [String(d._id), d]));
  const patientOf = byId(patients);
  const providerOf = byId(providers);
  const bookingOf = byId(bookings);
  const catalogOf = byId(catalogs);
  return conversations.map((c) => {
    const booking = bookingOf.get(String(c.bookingId));
    const other =
      viewerRole === "patient"
        ? { name: providerOf.get(String(c.providerId))?.fullName || null, photoUrl: providerOf.get(String(c.providerId))?.photoUrl || null }
        : { name: patientOf.get(String(c.patientId))?.fullName || null, photoUrl: null };
    const catalog = booking ? catalogOf.get(String(booking.catalogId)) : null;
    return {
      id: c._id,
      bookingId: c.bookingId,
      other,
      service: catalog ? { nameAr: catalog.nameAr, nameEn: catalog.nameEn } : null,
      booking: booking ? { status: booking.status, scheduledAt: booking.scheduledAt } : null,
      canSend: !!booking && !CLOSED_BOOKING.includes(booking.status),
      lastMessage: c.lastMessage || null,
      lastMessageAt: c.lastMessageAt,
      unread: c.unread?.[viewerRole] || 0
    };
  });
};

// GET /api/chat/conversations
const listConversations = async (user) => {
  const field = user.role === "patient" ? "patientUserId" : "providerUserId";
  const conversations = await Conversation.find({ [field]: user._id }).sort({ lastMessageAt: -1 }).limit(100).lean();
  return shapeConversations(conversations, user.role === "patient" ? "patient" : "provider");
};

// GET /api/chat/unread-count
const unreadCount = async (user) => {
  const role = user.role === "patient" ? "patient" : "provider";
  const [row] = await Conversation.aggregate([
    { $match: { [`${role}UserId`]: user._id } },
    { $group: { _id: null, n: { $sum: `$unread.${role}` } } }
  ]);
  return row?.n || 0;
};

// GET /api/chat/conversations/:id
const getConversation = async (user, conversationId) => {
  const { conversation, role } = await loadConversation(user, conversationId);
  const [shaped] = await shapeConversations([conversation], role);
  return shaped;
};

// GET /api/chat/by-booking/:bookingId   (the booking page opens its chat)
const getByBooking = async (user, bookingId) => {
  if (!isObjectId(bookingId)) throw httpError(404, "Booking not found.", "NOT_FOUND");
  const booking = await Booking.findById(bookingId).lean();
  if (!booking || (String(booking.patientUserId) !== String(user._id) && String(booking.providerUserId) !== String(user._id))) {
    throw httpError(404, "Booking not found.", "NOT_FOUND");
  }
  const conversation = await ensureConversation(booking);
  return getConversation(user, String(conversation._id));
};

// GET /api/chat/conversations/:id/messages?after=<messageId>&limit=
const listMessages = async (user, conversationId, query = {}) => {
  const { conversation, role } = await loadConversation(user, conversationId);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || 50, 1), 100);
  const filter = { conversationId: conversation._id };
  if (isObjectId(query.after)) filter._id = { $gt: query.after };
  // without "after": the latest page; with it: everything new, oldest first
  const messages = isObjectId(query.after)
    ? await ChatMessage.find(filter).sort({ _id: 1 }).limit(limit).lean()
    : (await ChatMessage.find(filter).sort({ _id: -1 }).limit(limit).lean()).reverse();
  return {
    messages: messages.map((m) => ({
      id: m._id,
      body: m.body,
      senderRole: m.senderRole,
      mine: m.senderRole === role,
      createdAt: m.createdAt
    })),
    unread: conversation.unread?.[role] || 0
  };
};

// POST /api/chat/conversations/:id/messages   { body }
const sendMessage = async (user, conversationId, { body }) => {
  const text = readText(body, "body", { min: 1, max: 2000, required: true });
  const { conversation, role } = await loadConversation(user, conversationId);
  const booking = await Booking.findById(conversation.bookingId).select("status").lean();
  if (!booking || CLOSED_BOOKING.includes(booking.status)) throw httpError(400, "This conversation is closed.", "CHAT_CLOSED");
  const message = await ChatMessage.create({ conversationId: conversation._id, senderUserId: user._id, senderRole: role, body: text });
  const other = role === "patient" ? "provider" : "patient";
  await Conversation.updateOne(
    { _id: conversation._id },
    {
      $set: { lastMessage: { body: text.slice(0, 140), senderRole: role, at: message.createdAt }, lastMessageAt: message.createdAt },
      $inc: { [`unread.${other}`]: 1 }
    }
  );
  return { id: message._id, body: message.body, senderRole: role, mine: true, createdAt: message.createdAt };
};

// POST /api/chat/conversations/:id/read
const markRead = async (user, conversationId) => {
  const { conversation, role } = await loadConversation(user, conversationId);
  await Conversation.updateOne({ _id: conversation._id }, { $set: { [`unread.${role}`]: 0 } });
  return { ok: true };
};

module.exports = {
  ensureConversation,
  listConversations,
  unreadCount,
  getConversation,
  getByBooking,
  listMessages,
  sendMessage,
  markRead
};
