// In-app chat over HTTP (v3): polled by the web, no socket server. Rules: services/chat.service.js.
const chat = require("../services/chat.service");
const { handle } = require("../utils/httpError");

const ok = (res, data, status = 200) => res.status(status).json({ success: true, data });

const conversations = handle(async (req, res) => ok(res, { conversations: await chat.listConversations(req.user) }));
const unread = handle(async (req, res) => ok(res, { unread: await chat.unreadCount(req.user) }));
const conversation = handle(async (req, res) => ok(res, { conversation: await chat.getConversation(req.user, req.params.id) }));
const byBooking = handle(async (req, res) => ok(res, { conversation: await chat.getByBooking(req.user, req.params.bookingId) }));
const messages = handle(async (req, res) => {
  res.set("Cache-Control", "no-store");
  ok(res, await chat.listMessages(req.user, req.params.id, req.query));
});
const send = handle(async (req, res) => ok(res, { message: await chat.sendMessage(req.user, req.params.id, req.body || {}) }, 201));
const read = handle(async (req, res) => ok(res, await chat.markRead(req.user, req.params.id)));

module.exports = { conversations, unread, conversation, byBooking, messages, send, read };
