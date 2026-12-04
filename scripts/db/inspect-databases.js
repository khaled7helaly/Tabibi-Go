#!/usr/bin/env node
/**
 * Read-only MongoDB inspection for the Tabibi Go shared-Atlas work.
 *
 * It answers the questions asked in the task (section 7):
 *   - which databases exist on the cluster and which one holds data,
 *   - which collections are duplicated between them,
 *   - how many documents each collection has,
 *   - a sample of the field names / shapes of each collection,
 *   - duplicate values on the identity fields (phone / email / googleId / transferReference),
 *     so we can see whether a merged unique index would fail.
 *
 * It NEVER writes, drops or deletes anything: it only runs listDatabases, listCollections,
 * countDocuments, findOne and distinct/aggregate reads.
 *
 * Usage (from this folder):
 *   node inspect-databases.js --uri "mongodb+srv://<user>:<pass>@cluster/…"
 *   node inspect-databases.js --uri "<uri>" --db TabibiGo-Users
 *   node inspect-databases.js --uri "<uri>" --db tabibi_go --db TabibiGo-Users
 *
 * The URI may be given with or without a database name. If no --db is given, every database
 * on the cluster is inspected (small clusters only; some databases are system ones).
 *
 * The URI is taken from --uri, else the MONGO_URI environment variable.
 * Credentials are never printed.
 */

const mongoose = require('mongoose');

const IDENTITY_FIELDS = ['phone', 'email', 'googleId', 'transferReference'];

const argv = process.argv.slice(2);
const getArgs = (flag) => argv.reduce((acc, value, i) => (value === flag ? acc.concat(argv[i + 1]) : acc), []);

const uri = getArgs('--uri')[0] || process.env.MONGO_URI;
const onlyDbs = getArgs('--db');
const SYSTEM_DBS = new Set(['admin', 'local', 'config']);

const redact = (value) => String(value || '').replace(/\/\/[^@]*@/, '//***:***@');

const sampleShape = (doc) => {
  const shape = {};
  for (const [key, value] of Object.entries(doc)) {
    if (value === null) shape[key] = 'null';
    else if (Array.isArray(value)) shape[key] = `[${value.length}]`;
    else if (value instanceof Date) shape[key] = 'Date';
    else if (typeof value === 'object' && value.constructor === Object) shape[key] = 'Object';
    else if (value && value._bsontype === 'ObjectId') shape[key] = 'ObjectId';
    else shape[key] = typeof value;
  }
  return shape;
};

const describeDatabase = async (client, dbName) => {
  const db = client.db(dbName);
  const collections = await db.listCollections().toArray();
  console.log(`\n=== database: ${dbName} (${collections.length} collections) ===`);

  for (const info of collections.sort((a, b) => a.name.localeCompare(b.name))) {
    const collection = db.collection(info.name);
    const count = await collection.countDocuments();
    const sample = await collection.findOne({});
    const indexes = await collection.indexes().catch(() => []);

    console.log(`\n  - ${info.name}: ${count} documents`);
    if (sample) console.log(`      fields: ${JSON.stringify(sampleShape(sample))}`);
    console.log(`      indexes: ${indexes.map((i) => `${i.name}${i.unique ? ' (unique)' : ''}`).join(', ')}`);

    // Duplicate check on the identity fields that carry a unique index in the shared schema.
    for (const field of IDENTITY_FIELDS) {
      const present = await collection.countDocuments({ [field]: { $exists: true, $ne: null } });
      if (present === 0) continue;
      const duplicates = await collection
        .aggregate([
          { $match: { [field]: { $exists: true, $ne: null } } },
          { $group: { _id: `$${field}`, count: { $sum: 1 } } },
          { $match: { count: { $gt: 1 } } },
          { $limit: 5 },
        ])
        .toArray();
      if (duplicates.length) {
        console.log(`      ! duplicate ${field}: ${duplicates.map((d) => `${d._id} x${d.count}`).join(', ')}`);
      }
    }
  }
};

const main = async () => {
  if (!uri) {
    console.error('Missing connection string. Pass --uri "<mongo uri>" or set MONGO_URI.');
    process.exit(2);
  }

  console.log(`Inspecting cluster (read-only): ${redact(uri)}`);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000, dbName: 'admin' });

  try {
    const client = mongoose.connection.getClient();
    let names = onlyDbs;
    if (!names.length) {
      const listed = await client.db().admin().listDatabases();
      names = listed.databases.map((d) => d.name).filter((n) => !SYSTEM_DBS.has(n));
    }
    for (const name of names) await describeDatabase(client, name);
    console.log('\nInspection finished. Nothing was modified.');
  } finally {
    await mongoose.disconnect();
  }
};

main().catch((err) => {
  console.error('Inspection failed:', err.message);
  process.exit(1);
});
