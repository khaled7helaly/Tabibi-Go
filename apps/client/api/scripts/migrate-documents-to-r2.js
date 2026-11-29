#!/usr/bin/env node
/**
 * One-off migration: copy legacy LOCAL document files (on disk) into Cloudflare R2 and point the
 * `User_Documents` record at the new object key.
 *
 * SAFETY (read before running):
 *   - DRY-RUN BY DEFAULT. Nothing is uploaded and nothing in MongoDB changes unless you pass `--apply`.
 *   - NEVER deletes or moves the local files: they stay on disk as a fallback during the transition.
 *   - NEVER overwrites an existing document version: one object key per document record (`_id`), so a
 *     re-run is idempotent and cannot clobber a different version.
 *   - Writes a JSON backup of every record it is about to change (only in `--apply` mode).
 *   - Verifies integrity: magic-number check before upload, and a HEAD size check after upload.
 *   - Detects duplicate content (same sha256) and reports it; each record still keeps its own key so
 *     deleting one document can never remove another's object.
 *
 * USAGE:
 *   node scripts/migrate-documents-to-r2.js                      # dry-run report
 *   node scripts/migrate-documents-to-r2.js --apply              # perform the migration
 *   node scripts/migrate-documents-to-r2.js --apply --limit=50   # small batch first
 *   node scripts/migrate-documents-to-r2.js --userId=<id>        # one user only
 *   node scripts/migrate-documents-to-r2.js --apply --backup=./backup.json --report=./report.json
 *
 * Requires the Client R2 (Object Read & Write) credentials in apps/client/api/.env for `--apply`.
 */

const path = require("path");
// Load the Client env file explicitly so the script works from any working directory.
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const fs = require("fs");
const crypto = require("crypto");
const mongoose = require("mongoose");
const connectDB = require("../src/config/database");
const { UserDocument } = require("../src/models/UserDocument");
const r2 = require("../src/services/r2.service");
const { isR2Configured, extensionForMime, r2EnvProblems } = require("../src/config/r2");
const { validateFileBufferSignature, MAX_FILE_SIZE } = require("../src/middleware/upload.middleware");

// ---- CLI ------------------------------------------------------------------------------------------
const args = process.argv.slice(2);
const hasFlag = (flag) => args.includes(flag);
const option = (name, fallback) => {
  const hit = args.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : fallback;
};

const APPLY = hasFlag("--apply");
const LIMIT = Number(option("limit", "0")) || 0;
const USER_ID = option("userId", null);
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const BACKUP_PATH = option("backup", path.join(__dirname, "backups", `r2-migration-backup-${stamp}.json`));
const REPORT_PATH = option("report", path.join(__dirname, "reports", `r2-migration-report-${stamp}.json`));

// ---- helpers --------------------------------------------------------------------------------------
const writeJson = (target, data) => {
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, JSON.stringify(data, null, 2));
};

const buildMigrationKey = (doc) => {
  const ext = extensionForMime(doc.mimeType) || path.extname(doc.storedFileName || "") || ".bin";
  const type = String(doc.documentType || "other").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40) || "other";
  return `documents/migrated/${String(doc.userId)}/${type}/${doc._id}${ext}`;
};

const sha256File = (filePath) =>
  new Promise((resolve, reject) => {
    const hash = crypto.createHash("sha256");
    const stream = fs.createReadStream(filePath);
    stream.on("data", (chunk) => hash.update(chunk));
    stream.on("end", () => resolve(hash.digest("hex")));
    stream.on("error", reject);
  });

const readFirstBytesLocal = (filePath, length = 16) => {
  const fd = fs.openSync(filePath, "r");
  try {
    const buffer = Buffer.alloc(length);
    fs.readSync(fd, buffer, 0, length, 0);
    return buffer;
  } finally {
    fs.closeSync(fd);
  }
};

// ---- main -----------------------------------------------------------------------------------------
const run = async () => {
  console.log("Cloudflare R2 document migration");
  console.log(`Mode: ${APPLY ? "APPLY (uploads to R2 and updates MongoDB)" : "DRY-RUN (no changes)"}`);

  if (APPLY && !isR2Configured()) {
    console.error("R2 is not configured. Missing:", r2EnvProblems().join(", "));
    console.error("Fill apps/client/api/.env (Client Object Read & Write credentials) before using --apply.");
    process.exitCode = 1;
    return;
  }

  await connectDB();

  // Legacy local records = anything not already on R2 ("local" or the field missing).
  const query = { storageProvider: { $ne: "r2" } };
  if (USER_ID) query.userId = new mongoose.Types.ObjectId(USER_ID);

  const findQuery = UserDocument.find(query).sort({ uploadedAt: 1 });
  if (LIMIT) findQuery.limit(LIMIT);
  const docs = await findQuery;

  const alreadyR2 = await UserDocument.countDocuments({ storageProvider: "r2" });

  const report = {
    startedAt: new Date().toISOString(),
    mode: APPLY ? "apply" : "dry-run",
    alreadyOnR2: alreadyR2,
    scanned: docs.length,
    wouldMigrate: 0,
    migrated: 0,
    alreadyUploaded: 0,
    missingFile: 0,
    signatureMismatch: 0,
    oversized: 0,
    duplicates: [],
    failures: [],
    items: []
  };
  const backup = [];
  const hashIndex = new Map(); // sha256 -> first document id seen (duplicate detection only)

  for (const doc of docs) {
    const item = {
      id: String(doc._id),
      userId: String(doc.userId),
      documentType: doc.documentType,
      storageKey: doc.storageKey,
      status: null,
      key: null,
      note: null
    };

    try {
      const localPath = doc.storageKey ? path.resolve(String(doc.storageKey)) : null;
      if (!localPath || !fs.existsSync(localPath)) {
        item.status = "missing_file";
        report.missingFile++;
        report.items.push(item);
        continue;
      }

      const stat = fs.statSync(localPath);
      if (stat.size > MAX_FILE_SIZE) {
        item.status = "oversized";
        report.oversized++;
        report.items.push(item);
        continue;
      }

      if (!validateFileBufferSignature(readFirstBytesLocal(localPath), doc.mimeType)) {
        item.status = "signature_mismatch";
        report.signatureMismatch++;
        report.items.push(item);
        continue;
      }

      const hash = await sha256File(localPath);
      if (hashIndex.has(hash)) {
        report.duplicates.push({ id: item.id, duplicateOf: hashIndex.get(hash) });
      } else {
        hashIndex.set(hash, item.id);
      }

      const key = buildMigrationKey(doc);
      item.key = key;
      backup.push({
        id: String(doc._id),
        storageProvider: doc.storageProvider || "local",
        storageKey: doc.storageKey,
        fileUrl: doc.fileUrl || null,
        migratedKey: key
      });

      if (!APPLY) {
        item.status = "would_migrate";
        report.wouldMigrate++;
        report.items.push(item);
        continue;
      }

      // Idempotent: if the object already exists with the same size, do not upload again.
      const head = await r2.headObject(key);
      if (head && Number(head.ContentLength) === stat.size) {
        item.status = "already_uploaded";
        report.alreadyUploaded++;
      } else {
        await r2.putObject({
          key,
          body: fs.readFileSync(localPath),
          contentType: doc.mimeType,
          contentLength: stat.size
        });
        const verify = await r2.headObject(key);
        if (!verify || Number(verify.ContentLength) !== stat.size) {
          throw new Error("Post-upload integrity check failed (size mismatch).");
        }
        item.status = "migrated";
        report.migrated++;
      }

      // Point the record at R2. The local file is intentionally LEFT IN PLACE.
      await UserDocument.updateOne(
        { _id: doc._id },
        { $set: { storageProvider: "r2", storageKey: key } }
      );

      report.items.push(item);
    } catch (err) {
      item.status = "failed";
      item.note = err.message;
      report.failures.push({ id: item.id, message: err.message });
      report.items.push(item);
    }
  }

  report.finishedAt = new Date().toISOString();

  writeJson(REPORT_PATH, report);
  if (APPLY && backup.length) writeJson(BACKUP_PATH, { createdAt: new Date().toISOString(), items: backup });

  console.log("");
  console.log("Summary");
  console.log(`  already on R2      : ${report.alreadyOnR2}`);
  console.log(`  scanned (local)    : ${report.scanned}`);
  console.log(`  would migrate      : ${report.wouldMigrate}`);
  console.log(`  migrated           : ${report.migrated}`);
  console.log(`  already uploaded   : ${report.alreadyUploaded}`);
  console.log(`  duplicate content  : ${report.duplicates.length}`);
  console.log(`  missing file       : ${report.missingFile}`);
  console.log(`  signature mismatch : ${report.signatureMismatch}`);
  console.log(`  oversized          : ${report.oversized}`);
  console.log(`  failed             : ${report.failures.length}`);
  console.log("");
  console.log(`Report: ${REPORT_PATH}`);
  if (APPLY && backup.length) console.log(`Backup: ${BACKUP_PATH}`);
  if (!APPLY) console.log("Dry-run only. Re-run with --apply to perform the migration.");
  console.log("Local files were NOT deleted. No document versions were overwritten.");
};

if (require.main === module) {
  run()
    .catch((err) => {
      console.error("Migration error:", err.message);
      process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());
}

module.exports = { run };
