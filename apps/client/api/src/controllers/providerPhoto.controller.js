// Provider profile photo, stored in Cloudflare R2; MongoDB keeps the object key (photoKey) and the public link (photoUrl).
//
//   POST /api/profiles/me/photo        (provider)  multipart "photo" → R2 → photoKey + photoUrl
//   GET  /api/profiles/photo/:profileId (public)    → 302 to a short-lived presigned R2 URL
//
// photoUrl is an absolute link to the GET route above, so the web app, the public page and the Admin
// dashboard can all use it as a normal <img src>. The bucket itself stays private.

const crypto = require("crypto");
const mongoose = require("mongoose");
const ProviderProfile = require("../models/ProviderProfile");
const r2 = require("../services/r2.service");
const { getProfileByUserId } = require("../services/profile.service");
const { publicBase } = require("../utils/localFileUrl");

// Real content check (the declared MIME type alone can be spoofed).
const SIGNATURES = [
  { mime: "image/jpeg", ext: ".jpg", test: (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { mime: "image/png", ext: ".png", test: (b) => b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 },
  {
    mime: "image/webp",
    ext: ".webp",
    test: (b) => b.length > 12 && b.subarray(0, 4).toString("ascii") === "RIFF" && b.subarray(8, 12).toString("ascii") === "WEBP"
  }
];

const PHOTO_URL_SECONDS = 600;

const uploadMyPhoto = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No photo uploaded. Send it in the "photo" field.' });
    }

    const kind = SIGNATURES.find((signature) => signature.test(req.file.buffer));
    if (!kind) {
      return res.status(400).json({
        success: false,
        message: "File signature mismatch. The photo must be a real JPEG, PNG or WebP image."
      });
    }

    const profile = await ProviderProfile.findOne({ userId: req.user._id }).select("+photoKey");
    if (!profile) {
      return res.status(404).json({ success: false, message: "Provider profile not found. Please complete your profile first." });
    }

    const key = `avatars/providers/${profile._id}/${Date.now()}-${crypto.randomBytes(8).toString("hex")}${kind.ext}`;
    await r2.putObject({ key, body: req.file.buffer, contentType: kind.mime, contentLength: req.file.size });

    const previousKey = profile.photoKey;
    profile.photoKey = key;
    // ?v= changes with every upload so browsers and the Admin never show a cached old photo.
    profile.photoUrl = `${publicBase()}/api/profiles/photo/${profile._id}?v=${Date.now()}`;
    try {
      await profile.save();
    } catch (error) {
      await r2.deleteObject(key).catch(() => {});
      throw error;
    }
    if (previousKey && previousKey !== key) {
      await r2.deleteObject(previousKey).catch((err) => console.warn("Could not delete old photo:", err.name || err.message));
    }

    // Same shape as GET /api/profiles/me
    const data = await getProfileByUserId(req.user);
    return res.status(200).json({ success: true, message: "Profile photo updated successfully.", data });
  } catch (error) {
    console.error("Upload Photo Error:", error.message);
    return res.status(error.statusCode || 500).json({ success: false, message: error.message || "Internal server error." });
  }
};

const servePhoto = async (req, res) => {
  try {
    const { profileId } = req.params;
    if (!mongoose.isValidObjectId(profileId)) {
      return res.status(404).json({ success: false, message: "Photo not found." });
    }
    const profile = await ProviderProfile.findById(profileId).select("+photoKey");
    if (!profile?.photoKey) {
      return res.status(404).json({ success: false, message: "Photo not found." });
    }
    const url = await r2.createDownloadUrl({ key: profile.photoKey, expiresIn: PHOTO_URL_SECONDS });
    // Cached for less time than the presigned URL lives, so a cached redirect is always still valid.
    res.set("Cache-Control", "public, max-age=300");
    return res.redirect(302, url);
  } catch (error) {
    console.error("Serve Photo Error:", error.message);
    return res.status(error.statusCode || 500).json({ success: false, message: error.message || "Internal server error." });
  }
};

module.exports = { uploadMyPhoto, servePhoto };
