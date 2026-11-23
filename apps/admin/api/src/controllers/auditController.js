const AuditLog = require('../models/auditLogModel');
// registers every model a target can point at, so populate() can find them
require('../models/providerApplicationModel');
require('../models/providerDocumentModel');
require('../models/interviewModel');
require('../models/practicalExamModel');
const catchAsync = require('../utils/catchAsync');
const paginate = require('../utils/paginate');

// A short summary of the target, whatever it is: staff -> name, email, role.
// Application or document -> status (+ documentType, fileName). Fields a model does not have are skipped.
const TARGET_SUMMARY = 'name email role status documentType fileName';

// GET /audit-logs?action=login.failed&actor=<staffId>&page=1&limit=20   (newest first)
exports.getAuditLogs = catchAsync(async (req, res) => {
  const { page, limit, skip } = paginate(req.query);

  // only plain strings are accepted, so operators like ?action[$ne]=x are ignored
  const filter = {};
  if (typeof req.query.action === 'string') filter.action = req.query.action;
  if (typeof req.query.actor === 'string') filter.actor = req.query.actor;

  const [logs, total] = await Promise.all([
    AuditLog.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      // includeInactive: still show the name of staff who were deactivated later
      .populate({ path: 'actor', select: 'name email role', options: { includeInactive: true } })
      .populate({ path: 'target', select: TARGET_SUMMARY, options: { includeInactive: true } }),
    AuditLog.countDocuments(filter),
  ]);

  res.status(200).json({ status: 'success', results: logs.length, total, page, data: { logs } });
});
