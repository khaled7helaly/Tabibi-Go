/**
 * Provider Profile Photo Service
 * Handles uploading and managing provider profile pictures via Cloudflare R2.
 * Updates the ProviderProfile.photoUrl with the public URL after successful upload.
 */

const ProviderProfile = require("../models/ProviderProfile");
const { R2_CONFIG, buildObjectKey, signUploadToken, verifyUploadToken } = require("../config/r2");
const { httpError } = require("../utils/httpError");

/**
 * Generate a presigned upload URL for a provider's profile photo.
 * Returns { uploadUrl, uploadToken } for the client to use.
 */
const generateProviderPhotoUploadToken = async (userId, { mimeType } = {}) => {
  if (!userId) throw httpError(400, "User ID is required.", "VALIDATION_ERROR");

  // Find the provider profile to get their ID
  const profile = await ProviderProfile.findOne({ userId }).select("_id");
  if (!profile) throw httpError(404, "Provider profile not found.", "NOT_FOUND");

  // Validate MIME type
  const allowedMimes = ["image/jpeg", "image/png", "image/webp"];
  if (mimeType && !allowedMimes.includes(mimeType)) {
    throw httpError(400, `MIME type must be one of: ${allowedMimes.join(", ")}`, "INVALID_MIME_TYPE");
  }

  // Build object key: documents/providers/{providerId}/profile-photo/{timestamp}-{random}.ext
  const finalMime = mimeType || "image/jpeg";
  const objectKey = buildObjectKey({
    scope: "providers",
    ownerId: profile._id,
    documentType: "profile-photo",
    mimeType: finalMime
  });

  // Create signed upload token
  const payload = {
    userId,
    profileId: profile._id,
    objectKey,
    mimeType: finalMime,
    e: Math.floor(Date.now() / 1000) + R2_CONFIG.uploadExpiresSeconds
  };

  const uploadToken = signUploadToken(payload);

  // Return the token (client will exchange it for a presigned URL in the frontend)
  return {
    uploadToken,
    objectKey,
    mimeType: finalMime,
    expiresIn: R2_CONFIG.uploadExpiresSeconds
  };
};

/**
 * Complete the provider photo upload after the client has uploaded to R2.
 * Verifies the token and updates the ProviderProfile.photoUrl.
 */
const completeProviderPhotoUpload = async (userId, { uploadToken, publicUrl } = {}) => {
  if (!uploadToken) throw httpError(400, "Upload token is required.", "VALIDATION_ERROR");
  if (!publicUrl) throw httpError(400, "Public URL is required.", "VALIDATION_ERROR");

  // Verify the token (throws if invalid/expired)
  const payload = verifyUploadToken(uploadToken);

  if (String(payload.userId) !== String(userId)) {
    throw httpError(403, "Upload token does not match the authenticated user.", "FORBIDDEN");
  }

  // Update the provider profile with the public photo URL
  const profile = await ProviderProfile.findByIdAndUpdate(
    payload.profileId,
    { photoUrl: publicUrl, photoKey: payload.objectKey },
    { new: true }
  );

  if (!profile) {
    throw httpError(404, "Provider profile not found.", "NOT_FOUND");
  }

  return {
    id: profile._id,
    photoUrl: profile.photoUrl,
    fullName: profile.fullName
  };
};

/**
 * Remove provider's profile photo.
 */
const removeProviderPhoto = async (userId) => {
  const profile = await ProviderProfile.findOne({ userId });
  if (!profile) throw httpError(404, "Provider profile not found.", "NOT_FOUND");

  // Clear the photoUrl (R2 deletion would be handled by an async cleanup task)
  profile.photoUrl = null;
  profile.photoKey = null;
  await profile.save();

  return { success: true, message: "Profile photo removed." };
};

module.exports = {
  generateProviderPhotoUploadToken,
  completeProviderPhotoUpload,
  removeProviderPhoto
};
