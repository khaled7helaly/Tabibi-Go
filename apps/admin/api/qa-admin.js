// TEMPORARY verification helper (created during AI QA; delete when done).
// Creates/removes a throwaway `admin` account used to sign in for end-to-end checks.
// Usage:  node qa-admin.js create | node qa-admin.js delete

const { loadEnv } = require('./src/config/env');
const { runWithDatabase } = require('./src/config/database');
const Staff = require('./src/models/staffModel');

loadEnv();

const EMAIL = 'qa-admin@tabibigo.test';
const PASSWORD = 'QaAdmin12345!';
const PERMISSIONS = ['providers', 'patients', 'services', 'bookings', 'reports', 'balance', 'commission'];

const mode = process.argv[2];

runWithDatabase('QA admin', async () => {
  await Staff.deleteOne({ email: EMAIL });
  if (mode === 'delete') {
    console.log(`Deleted QA admin (${EMAIL}) if present.`);
    return;
  }
  const staff = await Staff.create({
    name: 'QA Admin',
    email: EMAIL,
    password: PASSWORD,
    passwordConfirm: PASSWORD,
    role: 'admin',
    permissions: PERMISSIONS,
  });
  console.log(`Created QA admin: ${staff.email} id=${staff._id.toString()}`);
  console.log(`Password: ${PASSWORD}`);
});
