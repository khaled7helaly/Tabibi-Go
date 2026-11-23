// Writes one line to the audit log. A logging problem is printed to the console but never breaks the request.
//
//   await audit(req, 'staff.created', { target: staff._id, meta: { email, role } });
//   await audit(req, 'application.approved', { target: app._id, targetModel: 'ProviderApplication' });
//
// The actor defaults to the logged-in staff (req.staff). Pass it yourself when nobody is logged in yet (login).
// The target is a staff member unless you pass targetModel.

const AuditLog = require('../models/auditLogModel');

module.exports = async (
  req,
  action,
  { actor = req.staff?._id, target, targetModel = 'Staff', meta } = {}
) => {
  try {
    await AuditLog.create({
      action,
      actor,
      target,
      targetModel: target ? targetModel : undefined,
      meta,
      ip: req.ip,
      userAgent: (req.get('user-agent') || '').slice(0, 300),
    });
  } catch (err) {
    console.error('AUDIT LOG FAILED:', action, err.message);
  }
};
