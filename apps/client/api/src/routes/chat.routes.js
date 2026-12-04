const express = require("express");
const controller = require("../controllers/chat.controller");
const { authenticate } = require("../middleware/auth.middleware");

// /api/chat (v3): the patient <-> provider conversation of each confirmed booking. Polled by the web.
const router = express.Router();
router.use(authenticate);

router.get("/conversations", controller.conversations);
router.get("/unread-count", controller.unread);
router.get("/by-booking/:bookingId", controller.byBooking);
router.get("/conversations/:id", controller.conversation);
router.get("/conversations/:id/messages", controller.messages);
router.post("/conversations/:id/messages", controller.send);
router.post("/conversations/:id/read", controller.read);

module.exports = router;
