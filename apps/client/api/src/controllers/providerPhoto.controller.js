// POST /api/profiles/me/photo — sets ProviderProfile.photoUrl.
// The photo is public: it is shown on the provider's badge, the public profile and the Admin dashboard.
// photoUrl is an absolute URL (CLIENT_PUBLIC_URL/avatars/<file>) so the Admin app can display it as-is.

const crypto = require("crypto");
const fs = require("fs/promises");
const path = require("path");
const ProviderProfile = require("../models/ProviderProfile");
const { getProfileByUserId } = require("../services/profile.service");
const { AVATAR_DIR } = require("../middleware/avatarUpload.middleware");
const { publicBase } = require("../utils/localFileUrl");

// Real content check (the declared MIME type alone can be spoofed).
const SIGNATURES = [
  { ext: ".jpg", test: (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { ext: ".png", test: (b) => b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 },
  {
    ext: ".webp",
    test: (b) => b.length > 12 && b.subarray(0, 4).toString("ascii") === "RIFF" && b.subarray(8, 12).toString("ascii") === "WEBP"
  }
];

// Deletes the previous photo when it was stored by this server (never anything outside AVATAR_DIR).
const removePreviousPhoto = async (photoUrl) => {
  const match = /\/avatars\/([^/?#]+)$/.exec(photoUrl || "");
  if (!match) return;
  const fileName = path.basename(decodeURIComponent(match[1]));
  await fs.unlink(path.join(AVATAR_DIR, fileName)).catch(() => {});
};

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

    const profile = await ProviderProfile.findOne({ userId: req.user._id });
    if (!profile) {
      return res.status(404).json({ success: false, message: "Provider profile not found. Please complete your profile first." });
    }

    const fileName = `${profile._id}-${Date.now()}-${crypto.randomBytes(6).toString("hex")}${kind.ext}`;
    await fs.mkdir(AVATAR_DIR, { recursive: true });
    await fs.writeFile(path.join(AVATAR_DIR, fileName), req.file.buffer);

    const previous = profile.photoUrl;
    profile.photoUrl = `${publicBase()}/avatars/${fileName}`;
    await profile.save();
    await removePreviousPhoto(previous);

    // Same shape as GET /api/profiles/me
    const data = await getProfileByUserId(req.user);
    return res.status(200).json({ success: true, message: "Profile photo updated successfully.", data });
  } catch (error) {
    console.error("Upload Photo Error:", error.message);
    return res.status(error.statusCode || 500).json({ success: false, message: error.message || "Internal server error." });
  }
};

module.exports = { uploadMyPhoto };
