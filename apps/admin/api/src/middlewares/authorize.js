// Guards that run after protect: who may continue.
//   restrictTo('owner', 'super-admin')   only these roles
//   requirePermission('services')        only staff with this area (the owner always passes)
//   reauthenticate                        asks for the current password again before a sensitive action

const AppError = require('../utils/appError');
const catchAsync = require('../utils/catchAsync');
const checkCurrentPassword = require('../utils/checkCurrentPassword');

exports.restrictTo =
  (...roles) =>
  (req, res, next) => {
    if (!roles.includes(req.staff.role)) {
      return next(new AppError('You do not have permission to perform this action', 403));
    }
    next();
  };

exports.requirePermission = (area) => (req, res, next) => {
  if (!req.staff.hasPermission(area)) {
    return next(new AppError('You do not have permission to perform this action', 403));
  }
  next();
};

// A stolen token alone is not enough for these actions: the password is needed too
exports.reauthenticate = catchAsync(async (req, res, next) => {
  await checkCurrentPassword(req, res);
  next();
});
