// Starting a login session, shared by login, the two-factor step, change-password and turning two-factor on/off.
// The refresh token goes in the HttpOnly cookie and the access token in the JSON body (never the other way).

const Staff = require('../models/staffModel');
const Session = require('../models/sessionModel');
const audit = require('./audit');
const tokens = require('./tokens');
const { cleanupDate, timeLeft } = require('./sessionRules');

// A new access token for this session, plus the staff profile and any extra data (e.g. recovery codes)
const sendAccessToken = (res, statusCode, staff, session, extraData = {}) => {
  const token = tokens.signAccessToken(staff, session);
  res.status(statusCode).json({ status: 'success', token, data: { staff, ...extraData } });
};

// Creates a session for this device
const startSession = async (req, res, staff, statusCode, extraData) => {
  const refreshToken = tokens.createRefreshToken();
  const session = await Session.create({
    staff: staff._id,
    ip: req.ip,
    userAgent: (req.get('user-agent') || '').slice(0, 300),
    tokenHash: tokens.hashToken(refreshToken),
    expiresAt: cleanupDate(),
  });

  tokens.setRefreshCookie(res, refreshToken, timeLeft(session, staff.role));
  sendAccessToken(res, statusCode, staff, session, extraData);
};

// The last step of a login (after the password, and after the code for two-factor accounts)
const finishLogin = async (req, res, staff, extraData) => {
  await Staff.updateOne({ _id: staff._id }, { lastLoginAt: new Date() });
  await audit(req, 'login.success', { actor: staff._id });
  await startSession(req, res, staff, 200, extraData);
};

module.exports = { sendAccessToken, startSession, finishLogin };
