const express = require("express");
const router = express.Router();
const {
  listPublicProviders,
  getPublicProviderProfile
} = require("../controllers/publicProvider.controller");

// Keep this before /:id so "public" is not treated as a provider id.
router.get("/public", listPublicProviders);
router.get("/:id", getPublicProviderProfile);

module.exports = router;
