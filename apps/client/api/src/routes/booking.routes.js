const express = require("express");
const router = express.Router();
const { authenticate, authorizeRoles } = require("../middleware/auth.middleware");
const {
  createBooking,
  getMyBookings,
  getBooking,
  cancelPatientBooking,
  rateBooking,
  answerTimeProposal
} = require("../controllers/booking.controller");

// Patient booking endpoints require authenticated patient
router.use(authenticate, authorizeRoles("patient"));

// v3: a booking is created only when a request is agreed (offer accepted / direct request accepted): /api/requests
router.post("/", (req, res) =>
  res.status(410).json({ success: false, code: "WORKFLOW_REMOVED", message: "Book through /api/requests (public or direct request)." })
);
router.get("/", getMyBookings);
router.get("/:id", getBooking);
router.patch("/:id/cancel", cancelPatientBooking);
router.post("/:id/rating", rateBooking);
router.patch("/:id/time-proposal", answerTimeProposal);

module.exports = router;
