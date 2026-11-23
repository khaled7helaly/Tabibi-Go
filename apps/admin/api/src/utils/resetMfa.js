// Turns two-factor OFF for one staff account and ends all of its sessions (lost phone and no recovery codes).
// Shared by PATCH /staff/:id/mfa/reset (a higher role) and src/scripts/resetOwnerMfa.js (the owner).
// If the role requires two-factor, the next login sets it up again before any session (ADR-025).

const Staff = require('../models/staffModel');
const Session = require('../models/sessionModel');
const MfaCredential = require('../models/mfaCredentialModel');

module.exports = async (staffId) => {
  await MfaCredential.deleteOne({ staff: staffId });
  await Staff.updateOne({ _id: staffId }, { mfaEnabled: false });
  await Session.revokeAll(staffId);
};
