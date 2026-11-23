// Turns two-factor OFF for the OWNER and ends all of the owner's sessions: for a lost phone with no recovery codes.
// Only Khaled runs it, in his own terminal:   npm run reset-owner-mfa -- --yes
// At the next login the owner must set up Google Authenticator again before getting any session.

const path = require('path');
const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '..', '..', 'config.env'), quiet: true });
const Staff = require('../models/staffModel');
const AuditLog = require('../models/auditLogModel');
const resetMfa = require('../utils/resetMfa');

const run = async () => {
  try {
    if (!process.argv.includes('--yes')) {
      console.log('This turns OFF two-factor for the owner and logs the owner out on every device.');
      console.log('To do it, run:  npm run reset-owner-mfa -- --yes');
      return;
    }
    if (!process.env.MONGO_URI) throw new Error('Missing in config.env: MONGO_URI');
    await mongoose.connect(process.env.MONGO_URI);

    // includeInactive: find the owner even if it was deactivated by hand in the database
    const owners = await Staff.find({ role: 'owner' }).setOptions({ includeInactive: true });
    if (owners.length !== 1) throw new Error(`Expected exactly one owner, found ${owners.length}`);
    const owner = owners[0];

    await resetMfa(owner._id);
    await AuditLog.create({
      action: 'mfa.reset',
      target: owner._id,
      targetModel: 'Staff',
      ip: 'local script',
      userAgent: 'npm run reset-owner-mfa',
    });

    console.log(`Two-factor is OFF for the owner (${owner.email}) and every session was ended.`);
    console.log('At the next login the owner sets up Google Authenticator again.');
  } catch (err) {
    console.log('Reset failed:', err.message);
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  }
};

run();
