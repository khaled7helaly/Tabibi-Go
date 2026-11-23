// protect: every protected route starts here. It checks the access token and loads the staff and the session.
// ADR-028: the token is only a pointer to the session. The session must be active, belong to this staff, be inside
// the limits of the staff's CURRENT role, and be at the same generation. Otherwise the token stops at once.

const Staff = require('../models/staffModel');
const Session = require('../models/sessionModel');
const AppError = require('../utils/appError');
const catchAsync = require('../utils/catchAsync');
const { verifyAccessToken } = require('../utils/tokens');
const { checkSession } = require('../utils/sessionRules');

exports.protect = catchAsync(async (req, res, next) => {
  const header = req.headers.authorization;
  const token = header && header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return next(new AppError('You are not logged in. Please log in to get access.', 401));

  // A bad or expired token throws, and the error handler turns that into a 401
  const decoded = verifyAccessToken(token);
  if (!decoded.sub || !decoded.sid || !Number.isInteger(decoded.gen)) {
    return next(new AppError('Invalid token. Please log in again.', 401)); // e.g. a token from before this version
  }

  // Deactivated staff are invisible to find queries, so they stop here immediately
  const [staff, session] = await Promise.all([Staff.findById(decoded.sub), Session.findById(decoded.sid)]);
  if (!staff) {
    return next(new AppError('This staff account no longer exists or was deactivated.', 401));
  }

  // Ended (logout, revoke, ...), older than the role allows, or idle too long
  const problem = await checkSession(session, staff);
  if (problem) return next(problem);

  // A refresh happened after this token was made (maybe in another tab): only the newest access token works
  if (session.generation !== decoded.gen) {
    return next(new AppError('This access token was replaced by a newer one. Refresh it to continue.', 401));
  }
  if (staff.changedPasswordAfter(decoded.iat)) {
    return next(new AppError('The password was changed recently. Please log in again.', 401));
  }

  // Normal activity keeps the session alive (idle timeout). At most one write per minute.
  if (Date.now() - session.lastUsedAt > 60 * 1000) {
    await Session.updateOne({ _id: session._id }, { lastUsedAt: new Date() });
  }

  req.staff = staff;
  req.authSession = session;
  next();
});
