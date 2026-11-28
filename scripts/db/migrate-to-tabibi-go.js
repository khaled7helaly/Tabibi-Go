#!/usr/bin/env node
/**
 * Safe, idempotent migration of the legacy Tabibi Go databases into the single shared database
 * "tabibi_go" (see docs/database/SCHEMA.md section 1).
 *
 * Guarantees (task section 7):
 *   - DRY-RUN by default: nothing is written unless --apply is passed explicitly.
 *   - NON-DESTRUCTIVE: it only INSERTs documents that are missing in the target
 *     (updateOne + $setOnInsert + upsert). It never updates, never overwrites, never deletes,
 *     never drops a collection and never drops a database.
 *   - IDEMPOTENT: running it again inserts nothing new and reports 0 inserts.
 *   - ObjectIds are preserved: the whole document (including _id) is copied as-is, so every
 *     reference between documents keeps pointing at the same document.
 *   - BACKUP: with --backup <dir> it first writes every source collection to JSON files
 *     (extended JSON: {$oid}, {$date}) so the data can be restored by hand if needed.
 *
 * The "same logical collection" names are already aligned in code (Client models + Admin models
 * both use the SCHEMA.md collection names), so a document is copied under its own collection
 * name. No renaming happens here: anything renamed must be reviewed first.
 *
 * Usage (from this folder, after `npm install`):
 *   node migrate-to-tabibi-go.js --uri "<cluster uri>" --source TabibiGo-Users --backup ./backup
 *   node migrate-to-tabibi-go.js --uri "<cluster uri>" --source TabibiGo-Users --backup ./backup --apply
 *
 * Options:
 *   --uri <uri>            cluster connection string (defaults to MONGO_URI)
 *   --source <db>          source database to read from (repeatable). Required unless --all
 *   --all                  read every non-system database on the cluster
 *   --target-db <name>     target database (default: tabibi_go)
 *   --collections a,b,c    only these collections (default: all)
 *   --backup <dir>         write a JSON backup before copying
 *   --apply                actually write (otherwise dry-run)
 */

const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

const argv = process.argv.slice(2);
const has = (flag) => argv.includes(flag);
const getArgs = (flag) => argv.reduce((acc, v, i) => (v === flag ? acc.concat(argv[i + 1]) : acc), []);

const uri = getArgs('--uri')[0] || process.env.MONGO_URI;
const sources = getArgs('--source');
const readAll = has('--all');
const targetDbName = getArgs('--target-db')[0] || 'tabibi_go';
const onlyCollections = (getArgs('--collections')[0] || '').split(',').filter(Boolean);
const backupDir = getArgs('--backup')[0];
const apply = has('--apply');

const SYSTEM_DBS = new Set(['admin', 'local', 'config']);
const isSystemCollection = (name) => name.startsWith('system.');

// Extended-JSON replacer so backups can be restored with the same ObjectIds and dates.
const replacer = (key, value) => {
  if (value && value._bsontype === 'ObjectId') return { $oid: value.toString() };
  if (value instanceof Date) return { $date: value.toISOString() };
  return value;
};

const backupCollection = (sourceDb, name, docs) => {
  const dir = path.join(backupDir, sourceDb);
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `${name}.json`);
  fs.writeFileSync(file, JSON.stringify(docs, replacer, 2));
  return file;
};

const migrateCollection = async (client, sourceDb, name, report) => {
  const source = client.db(sourceDb).collection(name);
  const target = client.db(targetDbName).collection(name);
  const docs = await source.find({}).toArray();

  if (backupDir) backupCollection(sourceDb, name, docs);

  let inserted = 0;
  for (const doc of docs) {
    if (!apply) continue;
    const result = await target.updateOne({ _id: doc._id }, { $setOnInsert: doc }, { upsert: true });
    if (result.upsertedCount) inserted += 1;
  }

  const line = {
    source: sourceDb,
    collection: name,
    read: docs.length,
    inserted: apply ? inserted : `${docs.length} (dry-run)`,
    skippedExisting: apply ? docs.length - inserted : 0,
  };
  report.push(line);
  console.log(`  ${sourceDb}.${name}: read ${line.read}, inserted ${line.inserted}, already-present ${line.skippedExisting}`);
};

const main = async () => {
  if (!uri) {
    console.error('Missing connection string. Pass --uri "<mongo uri>" or set MONGO_URI.');
    process.exit(2);
  }
  if (!sources.length && !readAll) {
    console.error('Pass at least one --source <db> (or --all). Nothing will be guessed automatically.');
    process.exit(2);
  }

  console.log(`Mode: ${apply ? 'APPLY (writing)' : 'DRY-RUN (no writes)'} | target database: ${targetDbName}`);
  if (backupDir) console.log(`Backup directory: ${path.resolve(backupDir)}`);

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000, dbName: 'admin' });
  const client = mongoose.connection.getClient();
  const report = [];

  try {
    let dbs = sources;
    if (readAll) {
      const listed = await client.db().admin().listDatabases();
      dbs = listed.databases.map((d) => d.name).filter((n) => !SYSTEM_DBS.has(n) && n !== targetDbName);
    }

    for (const sourceDb of dbs) {
      if (sourceDb === targetDbName) {
        console.log(`  ${sourceDb}: skipped (same as target)`);
        continue;
      }
      console.log(`\nReading from ${sourceDb}`);
      const collections = await client.db(sourceDb).listCollections().toArray();
      for (const info of collections) {
        if (isSystemCollection(info.name)) continue;
        if (onlyCollections.length && !onlyCollections.includes(info.name)) continue;
        await migrateCollection(client, sourceDb, info.name, report);
      }
    }
  } finally {
    await mongoose.disconnect();
  }

  const totals = report.reduce((acc, r) => acc + r.read, 0);
  console.log(`\nDone. ${report.length} collections, ${totals} documents read${apply ? '' : ' (dry-run: nothing written)'}.`);
  if (!apply) console.log('Re-run the same command with --apply to perform the copy.');
};

main().catch((err) => {
  console.error('Migration failed:', err.message);
  process.exit(1);
});
