const crypto = require('node:crypto');
const path = require('path');
const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config({
  path: path.join(__dirname, '..', '..', 'config.env'),
  quiet: true,
});

const Staff = require('../models/staffModel');

const resetOwnerPassword = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const owners = await Staff.find({ role: 'owner' })
      .setOptions({ includeInactive: true });

    if (owners.length !== 1) {
      throw new Error(`Expected exactly one owner, found ${owners.length}`);
    }

    const owner = owners[0];

    // Generate a new random password
    const newPassword = crypto.randomBytes(18).toString('base64url');

    // Update the owner password
    owner.password = newPassword;
    owner.passwordConfirm = newPassword;

    // Reset failed login attempts and lock
    owner.failedLoginAttempts = 0;
    owner.lockedUntil = undefined;

    // Save triggers the bcrypt hashing middleware
    await owner.save();

    console.log('Owner password reset successfully!');
    console.log(`Email: ${owner.email}`);
    console.log(`New Password: ${newPassword}`);
    console.log('SAVE THIS PASSWORD NOW.');

  } catch (error) {
    console.error('Password reset failed:', error.message);
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
};

resetOwnerPassword();