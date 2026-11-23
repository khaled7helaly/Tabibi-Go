// Provider applications for the admin panel: the review queue, the full details, and the review actions
// (start review, decide each document, ask for an interview, approve or reject).
// Drafts are never shown: the provider has not submitted them yet. Needs the 'providers' permission.

const mongoose = require('mongoose');
const ProviderApplication = require('../models/providerApplicationModel');
const ProviderDocument = require('../models/providerDocumentModel');
const Interview = require('../models/interviewModel');
const PracticalExam = require('../models/practicalExamModel');
require('../models/providerProfileModel'); // registers the models used by populate()
require('../models/userModel');
const AppError = require('../utils/appError');
const catchAsync = require('../utils/catchAsync');
const paginate = require('../utils/paginate');
const audit = require('../utils/audit');
const { APPLICATION_STATUSES } = require('../utils/constants');

// Statuses an admin may filter by (everything except draft)
const VISIBLE_STATUSES = APPLICATION_STATUSES.filter((status) => status !== 'draft');
// While an application is in one of these, its documents can be decided and it can be approved or rejected
const OPEN_STATUSES = ['under_review', 'interview_required'];
const CHANGED_MEANWHILE = 'Someone else changed this just now. Reload it and try again.';

// mongoose.trusted: this $ne is ours, not user input, so sanitizeFilter lets it through
const notDraft = () => mongoose.trusted({ $ne: 'draft' });

// The provider's profile and the account behind it (email, phone)
const populateProvider = (select) => ({
  path: 'providerId',
  select,
  populate: { path: 'userId', select: 'email phone emailVerified phoneVerified isActive' },
});
// Staff who reviewed it, even if that staff was deactivated later
const populateReviewer = {
  path: 'reviewedBy',
  select: 'name email role',
  options: { includeInactive: true },
};

// ---------- helpers ----------

// A submitted (not draft) application, or 404
const findApplication = async (id) => {
  const application = await ProviderApplication.findOne({ _id: id, status: notDraft() });
  if (!application) throw new AppError('No application found with that ID', 404);
  return application;
};

// The action is only allowed when the application is in one of the `allowed` statuses
const checkStatus = (application, allowed, verb) => {
  if (!allowed.includes(application.status)) {
    throw new AppError(
      `Cannot ${verb} an application that is ${application.status}. It must be ${allowed.join(' or ')}.`,
      400
    );
  }
};

// body.rejectionReason: required text, 5 to 500 characters (the provider will read it)
const readRejectionReason = (body) => {
  const reason = typeof body.rejectionReason === 'string' ? body.rejectionReason.trim() : '';
  if (reason.length < 5 || reason.length > 500) {
    throw new AppError('rejectionReason is required (5 to 500 characters)', 400);
  }
  return reason;
};

// Saves the new status and writes the audit line.
// The update only matches if the status is still the one we read. So when two staff act on the same
// application at the same moment, only the first one wins and the second gets 409.
const changeStatus = async (req, res, application, status, action, rejectionReason = null) => {
  const updated = await ProviderApplication.findOneAndUpdate(
    { _id: application._id, status: application.status },
    { status, rejectionReason, reviewedBy: req.staff._id, reviewedAt: new Date() },
    { returnDocument: 'after', runValidators: true }
  ).populate(populateReviewer);
  if (!updated) throw new AppError(CHANGED_MEANWHILE, 409);

  await audit(req, action, {
    target: updated._id,
    targetModel: 'ProviderApplication',
    meta: { status, previousStatus: application.status, reason: rejectionReason || undefined },
  });
  res.status(200).json({ status: 'success', data: { application: updated } });
};

// Before approving: every document is approved, and if an interview was required, the provider passed one
const checkReadyToApprove = async (application) => {
  const byApplication = { applicationId: application._id };

  const documents = await ProviderDocument.find(byApplication).select('status');
  if (!documents.length) throw new AppError('This application has no documents to check', 400);
  const notApproved = documents.filter((document) => document.status !== 'approved').length;
  if (notApproved) {
    throw new AppError(
      `Approve every document first (${notApproved} of ${documents.length} not approved yet)`,
      400
    );
  }

  if (application.status !== 'interview_required') return;
  const [interviews, exams] = await Promise.all([
    Interview.find(byApplication).select('status result'),
    PracticalExam.find(byApplication).select('status result'),
  ]);
  const assessments = [...interviews, ...exams];
  const stillOpen = assessments.some(
    (item) => item.status === 'scheduled' || (item.status === 'completed' && item.result === 'pending')
  );
  if (stillOpen) {
    throw new AppError('Finish every scheduled interview and practical exam and record its result first', 400);
  }
  if (!assessments.some((item) => item.status === 'completed' && item.result === 'passed')) {
    throw new AppError('The provider must pass an interview or a practical exam first', 400);
  }
};

// Approves or rejects one document. The application must be under review, and the document must belong to it.
const decideDocument = async (req, res, status, rejectionReason = null) => {
  const application = await findApplication(req.params.id);
  if (!OPEN_STATUSES.includes(application.status)) {
    throw new AppError(
      `Documents can only be reviewed while the application is ${OPEN_STATUSES.join(' or ')} (it is ${application.status})`,
      400
    );
  }

  const document = await ProviderDocument.findOne({ _id: req.params.docId, applicationId: application._id });
  if (!document) throw new AppError('No document found with that ID in this application', 404);
  if (document.status === status) throw new AppError(`This document is already ${status}`, 400);

  // Same idea as changeStatus: only matches if nobody changed the document meanwhile
  const updated = await ProviderDocument.findOneAndUpdate(
    { _id: document._id, status: document.status },
    { status, rejectionReason, reviewedBy: req.staff._id, reviewedAt: new Date() },
    { returnDocument: 'after', runValidators: true }
  ).populate(populateReviewer);
  if (!updated) throw new AppError(CHANGED_MEANWHILE, 409);

  await audit(req, `document.${status}`, {
    target: updated._id,
    targetModel: 'ProviderDocument',
    meta: {
      status,
      previousStatus: document.status,
      documentType: updated.documentType,
      reason: rejectionReason || undefined,
    },
  });
  res.status(200).json({ status: 'success', data: { document: updated } });
};

// ---------- reading ----------

// GET /provider-applications?status=submitted&page=1&limit=20   (oldest submitted first, like a queue)
exports.getAllApplications = catchAsync(async (req, res) => {
  const { page, limit, skip } = paginate(req.query);
  const status = req.query.status ?? 'all';
  if (status !== 'all' && !VISIBLE_STATUSES.includes(status)) {
    throw new AppError(`status must be all or one of: ${VISIBLE_STATUSES.join(', ')}`, 400);
  }

  const filter = { status: status === 'all' ? notDraft() : status };

  const [applications, total] = await Promise.all([
    ProviderApplication.find(filter)
      .select('providerId professionId status submittedAt reviewedAt reviewedBy createdAt')
      .sort({ submittedAt: 1, _id: 1 })
      .skip(skip)
      .limit(limit)
      .populate(populateProvider('fullName profilePhoto location userId'))
      .populate(populateReviewer),
    ProviderApplication.countDocuments(filter),
  ]);

  res.status(200).json({
    status: 'success',
    results: applications.length,
    total,
    page,
    data: { applications },
  });
});

// GET /provider-applications/:id   (the application + profile + documents + interviews + practical exams)
exports.getApplication = catchAsync(async (req, res) => {
  const application = await ProviderApplication.findOne({ _id: req.params.id, status: notDraft() })
    .populate(populateProvider())
    .populate(populateReviewer);
  if (!application) throw new AppError('No application found with that ID', 404);

  const byApplication = { applicationId: application._id };
  const [documents, interviews, practicalExams] = await Promise.all([
    ProviderDocument.find(byApplication).sort({ createdAt: 1, _id: 1 }).populate(populateReviewer),
    Interview.find(byApplication).sort({ scheduledAt: -1 }).populate(populateReviewer),
    PracticalExam.find(byApplication).sort({ scheduledAt: -1 }).populate(populateReviewer),
  ]);

  res.status(200).json({
    status: 'success',
    data: { application, documents, interviews, practicalExams },
  });
});

// ---------- review actions ----------

// PATCH /provider-applications/:id/start-review   (submitted -> under_review)
exports.startReview = catchAsync(async (req, res) => {
  const application = await findApplication(req.params.id);
  checkStatus(application, ['submitted'], 'start reviewing');
  await changeStatus(req, res, application, 'under_review', 'application.review_started');
});

// PATCH /provider-applications/:id/require-interview   (under_review -> interview_required)
exports.requireInterview = catchAsync(async (req, res) => {
  const application = await findApplication(req.params.id);
  checkStatus(application, ['under_review'], 'require an interview for');
  await changeStatus(req, res, application, 'interview_required', 'application.interview_required');
});

// PATCH /provider-applications/:id/approve   (under_review | interview_required -> approved)
exports.approveApplication = catchAsync(async (req, res) => {
  const application = await findApplication(req.params.id);
  checkStatus(application, OPEN_STATUSES, 'approve');
  await checkReadyToApprove(application);
  await changeStatus(req, res, application, 'approved', 'application.approved');
});

// PATCH /provider-applications/:id/reject   body: { rejectionReason }   (under_review | interview_required -> rejected)
exports.rejectApplication = catchAsync(async (req, res) => {
  const rejectionReason = readRejectionReason(req.body);
  const application = await findApplication(req.params.id);
  checkStatus(application, OPEN_STATUSES, 'reject');
  await changeStatus(req, res, application, 'rejected', 'application.rejected', rejectionReason);
});

// PATCH /provider-applications/:id/documents/:docId/approve
exports.approveDocument = catchAsync(async (req, res) => {
  await decideDocument(req, res, 'approved');
});

// PATCH /provider-applications/:id/documents/:docId/reject   body: { rejectionReason }
exports.rejectDocument = catchAsync(async (req, res) => {
  await decideDocument(req, res, 'rejected', readRejectionReason(req.body));
});
