// Creates the single owner account. Run it yourself with: npm run seed
// The owner's password is generated randomly and printed ONCE, so save it right away.

const crypto = require('node:crypto');
const path = require('path');
const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '..', '..', 'config.env'), quiet: true });
const Staff = require('../models/staffModel');

const REQUIRED_ENV = ['MONGO_URI', 'OWNER_NAME', 'OWNER_EMAIL'];

const createOwner = async () => {
  try {
    const missing = REQUIRED_ENV.filter((name) => !process.env[name]);
    if (missing.length) throw new Error(`Missing in config.env: ${missing.join(', ')}`);

    await mongoose.connect(process.env.MONGO_URI);
    await Staff.init(); // builds the indexes (unique email, only one owner) before we insert

    // includeInactive: find the owner even if it was deactivated by hand in the database
    const existing = await Staff.findOne({ role: 'owner' }).setOptions({ includeInactive: true });
    if (existing) {
      console.log(`Owner already exists: ${existing.email}`);
      return;
    }

    // 18 random bytes = 24 URL-safe characters
    const password = crypto.randomBytes(18).toString('base64url');
    const owner = await Staff.create({
      name: process.env.OWNER_NAME,
      email: process.env.OWNER_EMAIL,
      password,
      passwordConfirm: password,
      role: 'owner',
    });

    console.log(`Owner created: ${owner.email}`);
    console.log(`Password: ${password}`);
    console.log('SAVE THIS PASSWORD NOW. It is shown only once and cannot be recovered.');
  } catch (err) {
    console.log('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

createOwner();
