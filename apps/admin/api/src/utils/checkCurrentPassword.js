// Checks the currentPassword in the request body against the logged-in staff's real password.
// Used before sensitive actions (middlewares/authorize.js) and by change-password. Returns the staff WITH the hash.
// A wrong password is 403, not 401: a 401 would make the frontend think the login expired and log the user out.

const Staff = require('../models/staffModel');
const AppError = require('./appError');

module.exports = async (req, res) => {
  const { currentPassword } = req.body;
  if (typeof currentPassword !== 'string' || !currentPassword) {
    throw new AppError('Please provide your currentPassword', 400);
  }
  const staff = await Staff.findById(req.staff.id).select('+password');
  if (!staff || !(await staff.correctPassword(currentPassword, staff.password))) {
    res.locals.wrongPassword = true; // lets reauthLimiter count wrong passwords only
    throw new AppError('Your current password is incorrect', 403);
  }
  return staff;
};
