// Two-factor sign-in with Google Authenticator (or any TOTP app), ADR-025.
//   verify                  second login step: mfaToken (from login) + the 6-digit code or a recovery code -> session
//   enroll/start + confirm  owner / super-admin without two-factor: set it up BEFORE the first session
//   setup / enable / disable / recovery-codes   a logged-in staff manages their own two-factor
// Turning two-factor on or off ends every session of the account and starts a fresh one here (ADR-028).

const mongoose = require('mongoose');
const Staff = require('../models/staffModel');
const Session = require('../models/sessionModel');
const MfaCredential = require('../models/mfaCredentialModel');
const AppError = require('../utils/appError');
const catchAsync = require('../utils/catchAsync');
const audit = require('../utils/audit');
const totp = require('../utils/totp');
const mfaCrypto = require('../utils/mfaCrypto');
const tokens = require('../utils/tokens');
const { startSession, finishLogin } = require('../utils/loginSession');
const { MFA } = require('../utils/constants');

const MINUTE = 60 * 1000;
const STEP_EXPIRED = 'Your sign-in step expired or is invalid. Please log in again.';

// ---------- wrong codes: counted per account, then a lock ----------

// 429 while the account's two-factor is locked
const checkNotLocked = (credential) => {
  if (credential.lockedUntil && credential.lockedUntil > Date.now()) {
    const minutes = Math.ceil((credential.lockedUntil - Date.now()) / MINUTE);
    throw new AppError(`Too many wrong codes. Try again in ${minutes} minute(s).`, 429);
  }
};

// Counts one wrong code and always throws: `message` with `status`, or 429 when this was one too many.
// $inc is atomic, so parallel guesses cannot slip past the counter.
const failCode = async (req, credential, staffId, { message, status, method }) => {
  const updated = await MfaCredential.findOneAndUpdate(
    { _id: credential._id },
    { $inc: { failedAttempts: 1 } },
    { returnDocument: 'after' }
  );
  await audit(req, 'mfa.failed', { target: staffId, meta: { method } });
  if (updated.failedAttempts >= MFA.maxFailures) {
    await MfaCredential.updateOne(
      { _id: credential._id },
      { lockedUntil: new Date(Date.now() + MFA.lockMinutes * MINUTE), failedAttempts: 0 }
    );
    await audit(req, 'mfa.locked', { target: staffId });
    throw new AppError(`Too many wrong codes. Two-factor sign-in is locked for ${MFA.lockMinutes} minutes.`, 429);
  }
  throw new AppError(message, status);
};

// ---------- the check shared by every action that needs a code ----------

// Checks body.code (6 digits) or body.recoveryCode and uses it up. wrongStatus is 401 before login and
// 403 when logged in (a 401 there would make the frontend think the login expired).
const useSecondFactor = async (req, staffId, { allowRecovery = true, wrongStatus }) => {
  const { code, recoveryCode } = req.body;
  const hasCode = code !== undefined;
  const hasRecovery = allowRecovery && recoveryCode !== undefined;
  if (hasCode === hasRecovery) {
    throw new AppError(allowRecovery ? 'Send code or recoveryCode (one of them, not both)' : 'Please provide code', 400);
  }

  const credential = await MfaCredential.findOne({ staff: staffId }).select('+secret +recoveryCodeHashes');
  if (!credential?.secret) throw new AppError('Two-factor authentication is not on for this account', 400);
  checkNotLocked(credential);

  const fail = (message, method) => failCode(req, credential, staffId, { message, status: wrongStatus, method });

  if (hasCode) {
    const result = totp.verifyCode(mfaCrypto.decryptSecret(credential.secret, staffId), code, credential.lastUsedStep);
    if (!result) return fail('Invalid code', 'totp');
    if (result.replay) return fail('This code was already used. Wait for the next one.', 'totp');
    // Use the step up in one conditional update: two requests with the same code cannot both pass
    const used = await MfaCredential.updateOne(
      { _id: credential._id, lastUsedStep: mongoose.trusted({ $lt: result.step }) },
      { $set: { lastUsedStep: result.step, failedAttempts: 0 }, $unset: { lockedUntil: 1 } }
    );
    if (used.modifiedCount !== 1) return fail('This code was already used. Wait for the next one.', 'totp');
    return { method: 'totp' };
  }

  // A recovery code works once: it is pulled out of the list in the same update that checks it
  if (typeof recoveryCode !== 'string') return fail('Invalid recovery code', 'recovery');
  const hash = mfaCrypto.hashRecoveryCode(recoveryCode);
  const after = await MfaCredential.findOneAndUpdate(
    { _id: credential._id, recoveryCodeHashes: hash },
    { $pull: { recoveryCodeHashes: hash }, $set: { failedAttempts: 0 }, $unset: { lockedUntil: 1 } },
    { returnDocument: 'after' }
  ).select('+recoveryCodeHashes');
  if (!after) return fail('Invalid recovery code', 'recovery');
  const recoveryCodesLeft = after.recoveryCodeHashes.length;
  await audit(req, 'mfa.recovery_used', { target: staffId, meta: { recoveryCodesLeft } });
  return { method: 'recovery', recoveryCodesLeft };
};

// ---------- turning it on: shared by setup/enable (logged in) and enroll (before the first session) ----------

// A NEW secret, waiting for its first code. Shown once.
const startPendingSecret = async (staff) => {
  const secret = totp.createSecret();
  const expiresAt = new Date(Date.now() + MFA.setupMinutes * MINUTE);
  await MfaCredential.findOneAndUpdate(
    { staff: staff._id },
    { pendingSecret: mfaCrypto.encryptSecret(secret, staff._id), pendingExpiresAt: expiresAt },
    { upsert: true, setDefaultsOnInsert: true }
  );
  return { secret, otpauthUrl: totp.otpauthUrl(secret, staff.email, MFA.issuer), expiresAt };
};

// The first code from the app turns the pending secret on. Returns the recovery codes (shown once).
const activatePendingSecret = async (req, staff, wrongStatus) => {
  if (req.body.code === undefined) throw new AppError('Please provide code', 400);
  const credential = await MfaCredential.findOne({ staff: staff._id }).select('+pendingSecret');
  if (!credential?.pendingSecret || credential.pendingExpiresAt < Date.now()) {
    throw new AppError('No setup in progress (or it expired). Start the setup again', 400);
  }
  checkNotLocked(credential);

  const result = totp.verifyCode(mfaCrypto.decryptSecret(credential.pendingSecret, staff._id), req.body.code, 0);
  if (!result?.step) {
    await failCode(req, credential, staff._id, { message: 'Invalid code', status: wrongStatus, method: 'totp' });
  }

  const recoveryCodes = mfaCrypto.createRecoveryCodes(MFA.recoveryCodes);
  // Only matches if this same pending secret is still there (no double enable)
  const activated = await MfaCredential.findOneAndUpdate(
    { _id: credential._id, pendingSecret: credential.pendingSecret },
    {
      $set: {
        secret: credential.pendingSecret,
        enabledAt: new Date(),
        lastUsedStep: result.step,
        recoveryCodeHashes: recoveryCodes.map(mfaCrypto.hashRecoveryCode),
        failedAttempts: 0,
      },
      $unset: { pendingSecret: 1, pendingExpiresAt: 1, lockedUntil: 1 },
    },
    { returnDocument: 'after' }
  );
  if (!activated) throw new AppError('Someone else changed this just now. Reload it and try again.', 409);

  await Staff.updateOne({ _id: staff._id }, { mfaEnabled: true });
  await audit(req, 'mfa.enabled', { actor: staff._id });
  return recoveryCodes;
};

// Ends every session of the account, then starts a new one for this device (with extra data in the body)
const restartSessions = async (req, res, staffId, extraData) => {
  await Session.revokeAll(staffId);
  const staff = await Staff.findById(staffId);
  await startSession(req, res, staff, 200, extraData);
};

// The account behind an mfaToken, checked again (still active, password not changed since)
const staffFromMfaToken = async (mfaToken, purpose) => {
  const decoded = tokens.verifyMfaToken(mfaToken, purpose);
  if (!decoded) throw new AppError(STEP_EXPIRED, 401);
  // Deactivated staff are invisible to find queries
  const staff = await Staff.findById(decoded.sub);
  if (!staff) throw new AppError('This staff account no longer exists or was deactivated.', 401);
  if (staff.changedPasswordAfter(decoded.iat)) throw new AppError(STEP_EXPIRED, 401);
  return staff;
};

// ---------- second login step ----------

// POST /auth/mfa/verify   body: { mfaToken, code } or { mfaToken, recoveryCode }
exports.verify = catchAsync(async (req, res) => {
  const staff = await staffFromMfaToken(req.body.mfaToken, 'mfa_login');
  if (!staff.mfaEnabled) throw new AppError(STEP_EXPIRED, 401);

  await useSecondFactor(req, staff._id, { wrongStatus: 401 });
  await finishLogin(req, res, staff);
});

// ---------- required roles: set up before the first session ----------

// POST /auth/mfa/enroll/start   body: { mfaToken }   (the mfaToken of a login that said mfaSetupRequired)
exports.enrollStart = catchAsync(async (req, res) => {
  const staff = await staffFromMfaToken(req.body.mfaToken, 'mfa_enroll');
  if (staff.mfaEnabled) throw new AppError('Two-factor authentication is already on', 400);

  const data = await startPendingSecret(staff);
  await audit(req, 'mfa.setup_started', { actor: staff._id });
  res.status(200).json({
    status: 'success',
    message: 'Add this key to Google Authenticator, then send a code to /auth/mfa/enroll/confirm',
    data,
  });
});

// POST /auth/mfa/enroll/confirm   body: { mfaToken, code }
// Turns two-factor on and logs in: the first session, with the recovery codes (shown once).
exports.enrollConfirm = catchAsync(async (req, res) => {
  const staff = await staffFromMfaToken(req.body.mfaToken, 'mfa_enroll');
  if (staff.mfaEnabled) throw new AppError('Two-factor authentication is already on', 400);

  const recoveryCodes = await activatePendingSecret(req, staff, 401);
  await Session.revokeAll(staff._id); // there should be none: a session must never survive turning two-factor on
  await finishLogin(req, res, await Staff.findById(staff._id), { recoveryCodes });
});

// ---------- the logged-in staff manages their own two-factor ----------

// POST /auth/mfa/setup   body: { currentPassword }   (the route asks for the password)
// Gives a NEW secret once. It only becomes active after POST /auth/mfa/enable with a code from the app.
exports.setup = catchAsync(async (req, res) => {
  if (req.staff.mfaEnabled) throw new AppError('Two-factor authentication is already on', 400);

  const data = await startPendingSecret(req.staff);
  await audit(req, 'mfa.setup_started');
  res.status(200).json({
    status: 'success',
    message: `Add this key to Google Authenticator, then send a code to /auth/mfa/enable within ${MFA.setupMinutes} minutes`,
    data,
  });
});

// POST /auth/mfa/enable   body: { code }   (the first code from the app proves it was added correctly)
// Answers with the recovery codes ONCE, and a fresh session (every other device must log in again with a code).
exports.enable = catchAsync(async (req, res) => {
  if (req.staff.mfaEnabled) throw new AppError('Two-factor authentication is already on', 400);

  const recoveryCodes = await activatePendingSecret(req, req.staff, 403);
  await restartSessions(req, res, req.staff._id, { recoveryCodes });
});

// POST /auth/mfa/disable   body: { currentPassword, code } or { currentPassword, recoveryCode }
// Not allowed for the roles that require two-factor (a lost phone is handled by a reset from a higher role).
exports.disable = catchAsync(async (req, res) => {
  if (!req.staff.mfaEnabled) throw new AppError('Two-factor authentication is not on', 400);
  if (MFA.requiredRoles.includes(req.staff.role)) {
    throw new AppError('Two-factor authentication is required for your role and cannot be turned off', 403);
  }

  await useSecondFactor(req, req.staff._id, { wrongStatus: 403 });
  await MfaCredential.deleteOne({ staff: req.staff._id });
  await Staff.updateOne({ _id: req.staff._id }, { mfaEnabled: false });

  await audit(req, 'mfa.disabled');
  await restartSessions(req, res, req.staff._id);
});

// POST /auth/mfa/recovery-codes   body: { currentPassword, code }
// New recovery codes, shown once. The old ones stop working.
exports.regenerateRecoveryCodes = catchAsync(async (req, res) => {
  if (!req.staff.mfaEnabled) throw new AppError('Two-factor authentication is not on', 400);

  await useSecondFactor(req, req.staff._id, { allowRecovery: false, wrongStatus: 403 });
  const recoveryCodes = mfaCrypto.createRecoveryCodes(MFA.recoveryCodes);
  await MfaCredential.updateOne(
    { staff: req.staff._id },
    { recoveryCodeHashes: recoveryCodes.map(mfaCrypto.hashRecoveryCode) }
  );

  await audit(req, 'mfa.recovery_regenerated', { meta: { recoveryCodesLeft: recoveryCodes.length } });
  res.status(200).json({ status: 'success', data: { recoveryCodes } });
});
