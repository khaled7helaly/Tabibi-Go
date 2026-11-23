// The session limits from SESSION_POLICY, shared by protect (every request) and POST /auth/refresh.
// They are checked here on every use, not left to the TTL index (ADR-028), and they come from the staff's
// CURRENT role in the database, so a new role applies at once.

const mongoose = require('mongoose');
const Session = require('../models/sessionModel');
const AppError = require('./appError');
const { SESSION_POLICY, MFA } = require('./constants');

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;

const MESSAGES = {
  ended: 'Your session has ended. Please log in again.',
  mfa: 'Two-factor authentication is required for your account. Please log in again to set it up.',
  password: 'The password was changed recently. Please log in again.',
  max: 'Your session reached its maximum length. Please log in again.',
  idle: 'Your session expired after inactivity. Please log in again.',
};

// Clean-up time for new sessions: the longest maximum of any role, so clean-up never cuts a session that is
// still allowed. The real end is checked by checkSession.
exports.cleanupDate = () =>
  new Date(Date.now() + Math.max(...Object.values(SESSION_POLICY).map((policy) => policy.maxHours)) * HOUR);

// When the session reaches the maximum length of this role (counted from login, ADR-028)
exports.endsAt = (session, role) =>
  new Date(session.createdAt.getTime() + SESSION_POLICY[role].maxHours * HOUR);

// Milliseconds left before that moment (the refresh cookie never lives longer than this)
exports.timeLeft = (session, role) => exports.endsAt(session, role).getTime() - Date.now();

// Query conditions for the sessions that are still inside the limits of this role (GET /auth/sessions).
// mongoose.trusted: these $gt are ours, not user input, so sanitizeFilter must let them through.
exports.aliveConditions = (role) => ({
  revokedAt: null,
  createdAt: mongoose.trusted({ $gt: new Date(Date.now() - SESSION_POLICY[role].maxHours * HOUR) }),
  lastUsedAt: mongoose.trusted({ $gt: new Date(Date.now() - SESSION_POLICY[role].idleMinutes * MINUTE) }),
});

// null if the session can be used. Otherwise a 401 error to send back.
// An idle or too old session is also ended for good, so it can never come back.
exports.checkSession = async (session, staff) => {
  let reason = null;
  if (!session || session.revokedAt || !session.staff.equals(staff._id)) reason = 'ended';
  // The CURRENT role needs two-factor and it is off (a session from before, a promotion, a reset): ADR-025
  else if (MFA.requiredRoles.includes(staff.role) && !staff.mfaEnabled) reason = 'mfa';
  else if (exports.timeLeft(session, staff.role) <= 0) reason = 'max';
  // Started before the last password change (even one made outside the API): a refresh must not keep it alive
  else if (staff.passwordChangedAt && session.createdAt < staff.passwordChangedAt) reason = 'password';
  else if (Date.now() - session.lastUsedAt.getTime() >= SESSION_POLICY[staff.role].idleMinutes * MINUTE) {
    reason = 'idle';
  }
  if (!reason) return null;

  if (reason !== 'ended') await Session.updateOne({ _id: session._id }, { revokedAt: new Date() });
  return new AppError(MESSAGES[reason], 401);
};

exports.SESSION_ENDED = MESSAGES.ended;
