// Bridges the Client's own `User_Documents` uploads into the SHARED `providerdocuments` collection so the
// Admin API can review them (SCHEMA.md 4.7). The Client keeps `User_Documents` and its whole upload/
// versioning flow unchanged - this only ADDS one shared row per active document at application submission.
//
// Guarantees:
//   * Idempotent: the shared row's `_id` is the source `User_Documents` `_id`, so re-running the bridge
//     updates nothing and creates nothing (a retry can never duplicate a document).
//   * Ownership / references preserved: `providerId` and `applicationId` come from the real records.
//   * Version history preserved: only the ACTIVE version of each document is bridged; because the row keeps
//     the version's `_id`, uploading a replacement later produces a new row while the old one stays behind.
//   * Partial failures are contained: one failing document never aborts the others, and never aborts the
//     caller - the caller gets a per-document failure list and can retry (the bridge is safe to call again).

const ProviderDocument = require("../models/ProviderDocument");
const { UserDocument } = require("../models/UserDocument");
const { localFileUrl } = require("../utils/localFileUrl");

// Client document type -> shared DOCUMENT_TYPES (SCHEMA.md section 3). Types not listed here (the
// patient-only `profile_photo`, `proof_of_address`, ...) are intentionally skipped.
const CLIENT_DOCUMENT_TYPE_TO_SHARED = {
  // Nurse
  nursing_graduation_certificate: "degree",
  nursing_practice_license: "license",
  nursing_syndicate_card: "syndicate_card",
  nursing_internship_certificate: "internship",
  // Physical Therapist
  pt_graduation_certificate: "degree",
  pt_practice_license: "license",
  pt_syndicate_card: "syndicate_card",
  pt_internship_certificate: "internship",
  postgraduate_specialization_certificate: "certificate",
  // Shared
  bls_certificate: "bls",
  national_id_front: "national_id",
  national_id_back: "national_id",
  experience_certificate: "experience",
  additional_training_certificate: "certificate",
  // Legacy aliases the Client still accepts
  graduation_certificate: "degree",
  professional_license: "license",
  syndicate_card: "syndicate_card",
  internship_certificate: "internship"
};

// Client document status -> shared DOCUMENT_STATUSES (SCHEMA.md section 3).
const CLIENT_STATUS_TO_SHARED = {
  pending_review: "pending",
  approved: "approved",
  rejected: "rejected"
};

const mapDocumentType = (clientType) => CLIENT_DOCUMENT_TYPE_TO_SHARED[clientType] || null;

// The value stored in the shared `fileUrl` is OPAQUE (SCHEMA.md 4.7: "opaque, never logged"). It is not a
// permanent public URL: private documents must never be exposed that way.
//   * R2 documents: the opaque object key. The Admin API turns it into a short-lived presigned GET URL.
//   * Local documents: an absolute URL under the Client's /uploads static route (legacy transition path).
//   * Local files live in <uploads>/<userId>/<file>, so the URL includes the user folder (see utils/localFileUrl).
const buildFileUrl = (doc) => {
  if (doc.storageProvider === "r2" && doc.storageKey) return doc.storageKey;
  if (doc.fileUrl && /^https?:\/\//i.test(doc.fileUrl)) return doc.fileUrl;
  return localFileUrl(doc);
};

/**
 * Idempotently write the provider's active uploaded documents into the shared `providerdocuments`
 * collection. Safe to call repeatedly. Never throws for per-document problems.
 * @returns {Promise<{created:number, skipped:number, failed:Array<{documentId:string, reason:string}>}>}
 */
const syncProviderDocuments = async ({ providerId, applicationId, userId }) => {
  const result = { created: 0, skipped: 0, failed: [] };

  if (!providerId || !applicationId || !userId) {
    result.failed.push({ documentId: null, reason: "providerId, applicationId and userId are required" });
    return result;
  }

  // Only the ACTIVE version of each document is what the Admin reviews.
  const docs = await UserDocument.find({ userId, isActiveVersion: true });

  for (const doc of docs) {
    const sharedType = mapDocumentType(doc.documentType);
    if (!sharedType) {
      result.skipped += 1; // not a provider document type (e.g. patient-only)
      continue;
    }

    const fileUrl = buildFileUrl(doc);
    if (!fileUrl) {
      result.failed.push({ documentId: String(doc._id), reason: "no file reference (fileUrl/storedFileName missing)" });
      continue;
    }

    const status = CLIENT_STATUS_TO_SHARED[doc.status] || "pending";

    // fileUrl / fileName are $set on every run (not only on insert): this repairs rows that were bridged
    // earlier with a broken local URL. They are file references only - the review fields stay untouched.
    const fileRef = { fileUrl, fileName: doc.originalFileName };
    const insert = {
      applicationId,
      providerId,
      documentType: sharedType,
      status
    };

    // SCHEMA.md 4.7: rejectionReason is required (5-500 chars) when rejected and forbidden otherwise.
    if (status === "rejected") {
      const reason = (doc.rejectionReason || "").trim();
      if (reason.length < 5 || reason.length > 500) {
        result.failed.push({ documentId: String(doc._id), reason: "rejected document has no valid rejectionReason (5-500 chars)" });
        continue;
      }
      insert.rejectionReason = reason;
    }

    try {
      // `_id` in the filter makes the write idempotent AND preserves the one-version-to-one-row link.
      const res = await ProviderDocument.updateOne(
        { _id: doc._id },
        { $setOnInsert: insert, $set: fileRef },
        { upsert: true }
      );
      if (res.upsertedCount > 0) result.created += 1;
      else result.skipped += 1;
    } catch (err) {
      result.failed.push({ documentId: String(doc._id), reason: err.message });
    }
  }

  return result;
};

module.exports = {
  syncProviderDocuments,
  mapDocumentType
};
