// Staff management. The owner manages super-admins and admins. A super-admin manages admins.
// Rules enforced in this file:
//   - you can only act on staff whose role is STRICTLY lower than yours (nobody can touch the owner)
//   - you can only give roles lower than yours, and only permissions you hold yourself
//   - every change is written to the audit log
// The routes ask for the current password before any change (see staffRoutes.js).

const mongoose = require('mongoose');
const Staff = require('../models/staffModel');
const Session = require('../models/sessionModel');
const AppError = require('../utils/appError');
const catchAsync = require('../utils/catchAsync');
const pick = require('../utils/pick');
const audit = require('../utils/audit');
const paginate = require('../utils/paginate');
const resetMfa = require('../utils/resetMfa');
const { ROLES, ROLE_RANK, PERMISSIONS } = require('../utils/constants');

const outranks = (roleA, roleB) => ROLE_RANK[roleA] > ROLE_RANK[roleB];

// The role must exist and be lower than the role of the staff who gives it
const checkRole = (actor, role) => {
  if (!ROLES.includes(role)) {
    throw new AppError(`Invalid role. Allowed roles: ${ROLES.join(', ')}`, 400);
  }
  if (!outranks(actor.role, role)) {
    throw new AppError('You can only give roles lower than your own', 403);
  }
};

// permissions must be an array of known area names. Returns it without duplicates.
const parsePermissions = (value) => {
  if (!Array.isArray(value) || !value.every((area) => PERMISSIONS.includes(area))) {
    throw new AppError(`permissions must be an array of: ${PERMISSIONS.join(', ')}`, 400);
  }
  return [...new Set(value)];
};

// You can only give permissions you hold yourself. Keeping one the target already has is fine.
const checkCanGrant = (actor, permissions, target) => {
  const denied = permissions.filter(
    (area) => !actor.hasPermission(area) && !target?.permissions.includes(area)
  );
  if (denied.length) {
    throw new AppError(`You cannot give permissions you do not have: ${denied.join(', ')}`, 403);
  }
};

// Finds the staff in :id and makes sure the logged-in staff outranks it
const findManageable = async (req, { includeInactive = false } = {}) => {
  const staff = await Staff.findById(req.params.id).select('+active').setOptions({ includeInactive });
  if (!staff) throw new AppError('No staff found with that ID', 404);
  if (!outranks(req.staff.role, staff.role)) {
    throw new AppError('You can only manage staff with a lower role than yours', 403);
  }
  return staff;
};

const sendStaff = (res, statusCode, staff) => {
  res.status(statusCode).json({ status: 'success', data: { staff } });
};

// POST /staff   body: { name, email, password, passwordConfirm, role, permissions, currentPassword }
exports.createStaff = catchAsync(async (req, res) => {
  const actor = req.staff;
  const data = pick(req.body, 'name', 'email', 'password', 'passwordConfirm');
  const role = req.body.role === undefined ? 'admin' : req.body.role;
  const permissions = parsePermissions(req.body.permissions === undefined ? [] : req.body.permissions);

  checkRole(actor, role);
  checkCanGrant(actor, permissions);

  const staff = await Staff.create({ ...data, role, permissions, createdBy: actor._id });

  await audit(req, 'staff.created', {
    target: staff._id,
    meta: { email: staff.email, role, permissions },
  });
  sendStaff(res, 201, staff);
});

// GET /staff?status=active|inactive|all&page=1&limit=20   (only staff below your own role)
exports.getAllStaff = catchAsync(async (req, res) => {
  const { page, limit, skip } = paginate(req.query);
  const status = req.query.status ?? 'active';
  if (!['active', 'inactive', 'all'].includes(status)) {
    throw new AppError('status must be active, inactive or all', 400);
  }

  // mongoose.trusted: this $in is ours, not user input, so sanitizeFilter must let it through
  const lowerRoles = ROLES.filter((role) => outranks(req.staff.role, role));
  const filter = { role: mongoose.trusted({ $in: lowerRoles }) };
  if (status === 'inactive') filter.active = false;

  const staff = await Staff.find(filter)
    .setOptions({ includeInactive: status !== 'active' }) // deactivated staff stay hidden unless asked for
    .select('+active')
    .sort({ createdAt: -1, _id: -1 })
    .skip(skip)
    .limit(limit);

  res.status(200).json({ status: 'success', results: staff.length, page, data: { staff } });
});

// GET /staff/:id
exports.getStaff = catchAsync(async (req, res) => {
  const staff = await findManageable(req, { includeInactive: true });
  sendStaff(res, 200, staff);
});

// PATCH /staff/:id/permissions   body: { permissions: ['services', 'reports'], currentPassword }
exports.updatePermissions = catchAsync(async (req, res) => {
  const staff = await findManageable(req);
  const permissions = parsePermissions(req.body.permissions);
  checkCanGrant(req.staff, permissions, staff);

  const previousPermissions = staff.permissions;
  staff.permissions = permissions;
  await staff.save();

  await audit(req, 'staff.permissions_changed', {
    target: staff._id,
    meta: { permissions, previousPermissions },
  });
  sendStaff(res, 200, staff);
});

// PATCH /staff/:id/role   body: { role: 'admin', currentPassword }
exports.updateRole = catchAsync(async (req, res) => {
  const staff = await findManageable(req);
  checkRole(req.staff, req.body.role);

  const previousRole = staff.role;
  staff.role = req.body.role;
  await staff.save();

  await audit(req, 'staff.role_changed', {
    target: staff._id,
    meta: { role: staff.role, previousRole },
  });
  sendStaff(res, 200, staff);
});

// PATCH /staff/:id/deactivate   body: { currentPassword }
exports.deactivateStaff = catchAsync(async (req, res) => {
  const staff = await findManageable(req);
  staff.active = false;
  // Also cancels every token issued before now, so reactivating later does not bring old tokens back to life
  staff.passwordChangedAt = new Date();
  await staff.save();
  await Session.revokeAll(staff._id); // logs them out of every device

  await audit(req, 'staff.deactivated', { target: staff._id });
  sendStaff(res, 200, staff);
});

// PATCH /staff/:id/mfa/reset   body: { currentPassword }
// For a lost phone: turns the staff's two-factor off and ends all of their sessions. If the role requires it,
// they set it up again at the next login. Only for staff below you (nobody can reset the owner here).
exports.resetMfa = catchAsync(async (req, res) => {
  const staff = await findManageable(req);
  if (!staff.mfaEnabled) throw new AppError('Two-factor authentication is not on for this account', 400);

  await resetMfa(staff._id);
  staff.mfaEnabled = false; // already saved by resetMfa; this only updates the copy we send back

  await audit(req, 'mfa.reset', { target: staff._id });
  sendStaff(res, 200, staff);
});

// PATCH /staff/:id/reactivate   body: { currentPassword }
exports.reactivateStaff = catchAsync(async (req, res) => {
  const staff = await findManageable(req, { includeInactive: true });
  if (staff.active !== false) throw new AppError('This staff account is already active', 400);

  staff.active = true;
  await staff.save();

  await audit(req, 'staff.reactivated', { target: staff._id });
  sendStaff(res, 200, staff);
});
