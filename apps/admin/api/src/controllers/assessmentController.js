// Interviews and practical exams of a provider application. Both work the same way, so the same three
// handlers are built for each: schedule, update (status / result / notes) and reschedule.
// They can only be changed while the application is interview_required. Needs the 'providers' permission.

const mongoose = require('mongoose');
const ProviderApplication = require('../models/providerApplicationModel');
const Interview = require('../models/interviewModel');
const PracticalExam = require('../models/practicalExamModel');
const AppError = require('../utils/appError');
const catchAsync = require('../utils/catchAsync');
const audit = require('../utils/audit');
const { ASSESSMENT_TYPES } = require('../utils/constants');

const DAY = 24 * 60 * 60 * 1000;
const MAX_DAYS_AHEAD = 180;
const CHANGED_MEANWHILE = 'Someone else changed this just now. Reload it and try again.';

// Staff who scheduled / updated it, even if that staff was deactivated later
const populateReviewer = { path: 'reviewedBy', select: 'name email role', options: { includeInactive: true } };

// The application must exist (not a draft) and be waiting for an interview or exam
const findApplication = async (id) => {
  // mongoose.trusted: this $ne is ours, not user input
  const application = await ProviderApplication.findOne({ _id: id, status: mongoose.trusted({ $ne: 'draft' }) });
  if (!application) throw new AppError('No application found with that ID', 404);
  if (application.status !== 'interview_required') {
    throw new AppError(
      `Interviews and practical exams can only be changed while the application is interview_required (it is ${application.status})`,
      400
    );
  }
  return application;
};

const isHttpsUrl = (value) => {
  if (typeof value !== 'string' || value.length > 500) return false;
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
};

// Reads and checks the schedule fields from the body.
// When rescheduling, `current` is the old item: anything not sent is copied from it (except scheduledAt).
const readSchedule = (body, typeField, label, current = {}) => {
  const type = body[typeField] ?? current[typeField];
  if (!ASSESSMENT_TYPES.includes(type)) throw new AppError(`${typeField} must be online or offline`, 400);

  const when = typeof body.scheduledAt === 'string' ? new Date(body.scheduledAt) : null;
  if (!when || Number.isNaN(when.getTime())) {
    throw new AppError('scheduledAt must be a date and time, for example 2026-12-01T10:00:00Z', 400);
  }
  if (when.getTime() <= Date.now()) throw new AppError('scheduledAt must be in the future', 400);
  if (when.getTime() > Date.now() + MAX_DAYS_AHEAD * DAY) {
    throw new AppError(`scheduledAt must be within the next ${MAX_DAYS_AHEAD} days`, 400);
  }

  const description = body.description ?? current.description;
  if (description !== undefined && (typeof description !== 'string' || description.length > 1000)) {
    throw new AppError('description must be text, up to 1000 characters', 400);
  }

  const data = { [typeField]: type, scheduledAt: when, description };
  if (type === 'online') {
    const meetingUrl = body.meetingUrl ?? current.meetingUrl;
    if (!isHttpsUrl(meetingUrl)) {
      throw new AppError(`An online ${label} needs a meetingUrl that starts with https://`, 400);
    }
    data.meetingUrl = meetingUrl;
  } else {
    const location = body.location ?? current.location;
    if (typeof location !== 'string' || location.trim().length < 3 || location.length > 300) {
      throw new AppError(`An offline ${label} needs a location (3 to 300 characters)`, 400);
    }
    data.location = location.trim();
  }
  return data;
};

// Builds the handlers for one kind (interviews or practical exams)
const buildHandlers = ({ Model, typeField, label, action, key, targetModel }) => {
  // The item must belong to the application in the URL
  const findItem = async (application, itemId) => {
    const item = await Model.findOne({ _id: itemId, applicationId: application._id });
    if (!item) throw new AppError(`No ${label} found with that ID in this application`, 404);
    return item;
  };

  const auditItem = (req, event, item, meta) =>
    audit(req, `${action}.${event}`, { target: item._id, targetModel, meta });

  // POST /provider-applications/:id/<kind>   body: { <type>, scheduledAt, meetingUrl | location, description }
  const schedule = catchAsync(async (req, res) => {
    const application = await findApplication(req.params.id);
    const data = readSchedule(req.body, typeField, label);

    const item = await Model.create({ ...data, applicationId: application._id, reviewedBy: req.staff._id });

    await auditItem(req, 'scheduled', item, { status: item.status, scheduledAt: item.scheduledAt });
    res.status(201).json({ status: 'success', data: { [key]: item } });
  });

  // PATCH /provider-applications/:id/<kind>/:itemId   body: { status?, result?, notes? }
  //   status: scheduled -> completed | cancelled (only once, and "completed" only after the scheduled time)
  //   result: pending -> passed | failed (only for a completed one, and only once)
  const update = catchAsync(async (req, res) => {
    const { status, result, notes } = req.body;
    if (status === undefined && result === undefined && notes === undefined) {
      throw new AppError('Send at least one of: status, result, notes', 400);
    }
    if (status !== undefined && !['completed', 'cancelled'].includes(status)) {
      throw new AppError('status can only be changed to completed or cancelled (use /reschedule for a new time)', 400);
    }
    if (result !== undefined && !['passed', 'failed'].includes(result)) {
      throw new AppError('result must be passed or failed', 400);
    }
    if (notes !== undefined && (typeof notes !== 'string' || notes.length > 2000)) {
      throw new AppError('notes must be text, up to 2000 characters', 400);
    }

    const application = await findApplication(req.params.id);
    const item = await findItem(application, req.params.itemId);

    if (status !== undefined && item.status !== 'scheduled') {
      throw new AppError(`This ${label} is already ${item.status}`, 400);
    }
    if (status === 'completed' && item.scheduledAt.getTime() > Date.now()) {
      throw new AppError(`This ${label} cannot be completed before its scheduled time`, 400);
    }
    if (result !== undefined) {
      if ((status ?? item.status) !== 'completed') {
        throw new AppError(`A result can only be recorded for a completed ${label}`, 400);
      }
      if (item.result !== 'pending') throw new AppError(`The result was already recorded (${item.result})`, 400);
    }

    const changes = { reviewedBy: req.staff._id };
    if (status !== undefined) changes.status = status;
    if (result !== undefined) changes.result = result;
    if (notes !== undefined) changes.notes = notes.trim();

    // Only matches if nobody changed the status or result meanwhile (409 otherwise)
    const updated = await Model.findOneAndUpdate(
      { _id: item._id, status: item.status, result: item.result },
      changes,
      { returnDocument: 'after', runValidators: true }
    ).populate(populateReviewer);
    if (!updated) throw new AppError(CHANGED_MEANWHILE, 409);

    await auditItem(req, 'updated', updated, {
      status: updated.status,
      previousStatus: item.status,
      result: updated.result,
      previousResult: item.result,
    });
    res.status(200).json({ status: 'success', data: { [key]: updated } });
  });

  // POST /provider-applications/:id/<kind>/:itemId/reschedule   body: { scheduledAt, ... anything to change }
  // The old one becomes "rescheduled" and a new one is created with the new time (SCHEMA.md).
  const reschedule = catchAsync(async (req, res) => {
    const application = await findApplication(req.params.id);
    const item = await findItem(application, req.params.itemId);
    if (item.status !== 'scheduled') {
      throw new AppError(`Only a scheduled ${label} can be rescheduled (this one is ${item.status})`, 400);
    }

    // Check the new one BEFORE touching the old one, so a bad body never leaves the old one without a replacement
    const replacement = new Model({
      ...readSchedule(req.body, typeField, label, item),
      applicationId: application._id,
      reviewedBy: req.staff._id,
    });
    await replacement.validate();

    const previous = await Model.findOneAndUpdate(
      { _id: item._id, status: 'scheduled' },
      { status: 'rescheduled', reviewedBy: req.staff._id },
      { returnDocument: 'after' }
    );
    if (!previous) throw new AppError(CHANGED_MEANWHILE, 409);
    await replacement.save();

    await auditItem(req, 'rescheduled', replacement, {
      scheduledAt: replacement.scheduledAt,
      previousScheduledAt: item.scheduledAt,
    });
    res.status(201).json({ status: 'success', data: { [key]: replacement, previous } });
  });

  return { schedule, update, reschedule };
};

exports.interviews = buildHandlers({
  Model: Interview,
  typeField: 'interviewType',
  label: 'interview',
  action: 'interview',
  key: 'interview',
  targetModel: 'Interview',
});

exports.exams = buildHandlers({
  Model: PracticalExam,
  typeField: 'examType',
  label: 'practical exam',
  action: 'exam',
  key: 'practicalExam',
  targetModel: 'PracticalExam',
});
