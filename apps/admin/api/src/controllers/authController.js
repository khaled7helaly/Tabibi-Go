// Authentication: login, refresh, change password, logout and the "my sessions" screens.
// Login creates a session (one per device) and gives two tokens: a short access token in the JSON body and a
// refresh token in an HttpOnly cookie. POST /auth/refresh swaps the refresh token for a new pair (ADR-028).
// On a two-factor account the login stops after the password and mfaController.js finishes it with the code.
// The guards (protect, restrictTo, requirePermission, reauthenticate) live in src/middlewares.

const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');
const Staff = require('../models/staffModel');
const Session = require('../models/sessionModel');
const AppError = require('../utils/appError');
const catchAsync = require('../utils/catchAsync');
const audit = require('../utils/audit');
const checkCurrentPassword = require('../utils/checkCurrentPassword');
const tokens = require('../utils/tokens');
const { sendAccessToken, startSession, finishLogin } = require('../utils/loginSession');
const { checkSession, endsAt, timeLeft, aliveConditions, SESSION_ENDED } = require('../utils/sessionRules');
const { MFA } = require('../utils/constants');

const MAX_FAILED_LOGINS = 5;
const LOCK_MINUTES = 15;

// A wrong email must take as long as a wrong password, so the response time does not reveal which emails exist.
// This hash is used for the comparison when the email is not found.
const DUMMY_HASH = bcrypt.hashSync(crypto.randomBytes(16).toString('hex'), 12);

// POST /auth/login   body: { email, password }
exports.login = catchAsync(async (req, res, next) => {
  const { email, password } = req.body;
  // Must be plain strings. This stops {"email": {"$gt": ""}} from ever reaching the database.
  if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
    return next(new AppError('Please provide email and password', 400));
  }

  const staff = await Staff.findOne({ email }).select('+password');

  // Unknown or deactivated email: same bcrypt work and same message as a wrong password
  if (!staff) {
    await bcrypt.compare(password, DUMMY_HASH);
    await audit(req, 'login.failed', { meta: { email: email.slice(0, 254) } });
    return next(new AppError('Incorrect email or password', 401));
  }

  if (staff.lockedUntil && staff.lockedUntil > Date.now()) {
    const minutes = Math.ceil((staff.lockedUntil - Date.now()) / 60000);
    return next(new AppError(`Too many failed attempts. Try again in ${minutes} minute(s).`, 429));
  }

  if (!(await staff.correctPassword(password, staff.password))) {
    // $inc is atomic, so parallel wrong guesses cannot slip past the counter
    const updated = await Staff.findByIdAndUpdate(
      staff._id,
      { $inc: { failedLoginAttempts: 1 } },
      { returnDocument: 'after' }
    );
    await audit(req, 'login.failed', { target: staff._id, meta: { email: staff.email } });

    if (updated?.failedLoginAttempts >= MAX_FAILED_LOGINS) {
      const lockedUntil = new Date(Date.now() + LOCK_MINUTES * 60 * 1000);
      await Staff.updateOne({ _id: staff._id }, { lockedUntil, failedLoginAttempts: 0 });
      await audit(req, 'login.locked', { target: staff._id });
      return next(
        new AppError(`Too many failed attempts. The account is locked for ${LOCK_MINUTES} minutes.`, 429)
      );
    }
    return next(new AppError('Incorrect email or password', 401));
  }

  // The password is right: clear the failure counter and the lock
  await Staff.updateOne({ _id: staff._id }, { failedLoginAttempts: 0, $unset: { lockedUntil: 1 } });

  // Two-factor account: no session yet. The code from the authenticator app comes next (POST /auth/mfa/verify).
  if (staff.mfaEnabled) {
    await audit(req, 'login.mfa_challenge', { actor: staff._id });
    return res.status(200).json({
      status: 'success',
      mfaRequired: true,
      mfaToken: tokens.signMfaToken(staff, 'mfa_login'),
      message: `Enter the 6-digit code from your authenticator app within ${MFA.challengeMinutes} minutes`,
    });
  }

  // Two-factor is required for this role but not set up yet: still no session (ADR-025).
  // The setup comes next (POST /auth/mfa/enroll/start, then /enroll/confirm with the first code).
  if (MFA.requiredRoles.includes(staff.role)) {
    await audit(req, 'login.mfa_setup_required', { actor: staff._id });
    return res.status(200).json({
      status: 'success',
      mfaSetupRequired: true,
      mfaToken: tokens.signMfaToken(staff, 'mfa_enroll'),
      message: `Two-factor authentication is required for your role. Set it up within ${MFA.setupMinutes} minutes`,
    });
  }

  await finishLogin(req, res, staff);
});

// POST /auth/refresh   (no body: the refresh token comes from the HttpOnly cookie)
// Rotation (ADR-028): every refresh gives a new access token AND a new refresh token, and the old one dies.
// An old refresh token coming back means someone copied it, so the whole session is ended.
// A refresh is not activity: lastUsedAt does not move, so the idle timeout keeps counting.
exports.refresh = catchAsync(async (req, res, next) => {
  // Every refusal also deletes the cookie, so the browser stops sending a dead token
  const refuse = (error) => {
    tokens.clearRefreshCookie(res);
    return next(typeof error === 'string' ? new AppError(error, 401) : error);
  };

  // Missing or not shaped like one of our tokens. Its own message (not protect's), so it is clear this came from refresh.
  const refreshToken = tokens.readRefreshCookie(req);
  if (!refreshToken) return refuse('No refresh token was sent. Please log in again.');

  const hash = tokens.hashToken(refreshToken);
  const session = await Session.findOne({
    $or: [{ tokenHash: hash }, { previousTokenHash: hash }],
  }).select('+tokenHash');
  if (!session) return refuse(SESSION_ENDED);

  // Deactivated staff are invisible to find queries (and their sessions were already revoked)
  const staff = await Staff.findById(session.staff);
  if (!staff) return refuse('This staff account no longer exists or was deactivated.');

  // Ended, older than the CURRENT role allows, or idle too long
  const problem = await checkSession(session, staff);
  if (problem) return refuse(problem);

  const endAsStolen = async () => {
    await Session.updateOne({ _id: session._id }, { revokedAt: new Date() });
    await audit(req, 'refresh.reuse_detected', { target: session.staff });
    return refuse(
      'This login was used from another place, so it was ended for your safety. Please log in again.'
    );
  };

  // The previous refresh token of a live session came back: reuse
  if (session.tokenHash !== hash) return endAsStolen();

  // One conditional update: it only matches while this token is still the current one. If it matches nothing,
  // another request used the same token first. ADR-028 has no grace window, so that is reuse too.
  const newRefreshToken = tokens.createRefreshToken();
  const rotated = await Session.findOneAndUpdate(
    { _id: session._id, tokenHash: hash, generation: session.generation, revokedAt: null },
    {
      tokenHash: tokens.hashToken(newRefreshToken),
      previousTokenHash: hash,
      $inc: { generation: 1 },
    },
    { returnDocument: 'after' }
  );
  if (!rotated) return endAsStolen();

  tokens.setRefreshCookie(res, newRefreshToken, timeLeft(rotated, staff.role));
  sendAccessToken(res, 200, staff, rotated);
});

// GET /auth/me
exports.getMe = (req, res) => {
  res.status(200).json({ status: 'success', data: { staff: req.staff } });
};

// PATCH /auth/change-password   body: { currentPassword, newPassword, newPasswordConfirm }
exports.changeMyPassword = catchAsync(async (req, res, next) => {
  const staff = await checkCurrentPassword(req, res);
  const { currentPassword, newPassword, newPasswordConfirm } = req.body;

  if (typeof newPassword !== 'string' || typeof newPasswordConfirm !== 'string') {
    return next(new AppError('Please provide newPassword and newPasswordConfirm', 400));
  }
  if (newPassword === currentPassword) {
    return next(new AppError('The new password must be different from the current one', 400));
  }

  staff.password = newPassword;
  staff.passwordConfirm = newPasswordConfirm;
  await staff.save(); // hashes it and records passwordChangedAt, so every old token stops working

  await Session.revokeAll(staff._id); // log out every device; this one gets a fresh session below
  await audit(req, 'password.changed');
  await startSession(req, res, staff, 200);
});

// POST /auth/logout   (ends this device's session and deletes its refresh cookie)
exports.logout = catchAsync(async (req, res) => {
  await Session.updateOne({ _id: req.authSession._id }, { revokedAt: new Date() });
  tokens.clearRefreshCookie(res);
  await audit(req, 'logout');
  res.status(200).json({ status: 'success', message: 'Logged out' });
});

// POST /auth/logout-all   (ends the sessions on every device)
exports.logoutAll = catchAsync(async (req, res) => {
  await Session.revokeAll(req.staff._id);
  tokens.clearRefreshCookie(res);
  await audit(req, 'logout.all');
  res.status(200).json({ status: 'success', message: 'Logged out from every device' });
});

// GET /auth/sessions   (my open sessions, most recently used first)
exports.getMySessions = catchAsync(async (req, res) => {
  const sessions = await Session.find({
    staff: req.staff._id,
    ...aliveConditions(req.staff.role),
  }).sort({ lastUsedAt: -1 });

  res.status(200).json({
    status: 'success',
    results: sessions.length,
    data: {
      sessions: sessions.map((session) => {
        const data = session.toObject();
        delete data.expiresAt; // clean-up time only, not when the session really ends
        return {
          ...data,
          endsAt: endsAt(session, req.staff.role), // the latest moment this session can live
          current: session._id.equals(req.authSession._id), // the device that sent this request
        };
      }),
    },
  });
});

// DELETE /auth/sessions/:id   (ends one of my sessions, for example a device I lost)
exports.revokeSession = catchAsync(async (req, res, next) => {
  const session = await Session.findOneAndUpdate(
    { _id: req.params.id, staff: req.staff._id, revokedAt: null },
    { revokedAt: new Date() }
  );
  if (!session) return next(new AppError('No open session found with that ID', 404));

  // Ending the session of this same device: its refresh cookie is dead too
  if (session._id.equals(req.authSession._id)) tokens.clearRefreshCookie(res);
  await audit(req, 'session.revoked');
  res.status(200).json({ status: 'success', message: 'Session ended' });
});
