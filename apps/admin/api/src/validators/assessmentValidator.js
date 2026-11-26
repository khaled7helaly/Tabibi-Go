// Request checks for interviews and practical exams: the schedule fields and the update body.
// readSchedule is shared: the application's interviews and exams (Step 7), their reschedule (assessmentService.js,
// missing fields come from the old item), and the exam of a service (Step 14, with stricter options).

const AppError = require('../utils/appError');
const { DAY, MINUTE } = require('../utils/time');
const { validate } = require('./common');
const { ASSESSMENT_TYPES } = require('../constants');

const MAX_DAYS_AHEAD = 180;
const WITH_TIMEZONE = /(Z|[+-]\d{2}:?\d{2})$/i; // ends with Z or an offset such as +02:00

// The exam of a service (Step 14) must be at least 5 minutes ahead and say its timezone
exports.SERVICE_EXAM_RULES = { minLeadMinutes: 5, requireTimezone: true };

const isHttpsUrl = (value) => {
  if (typeof value !== 'string' || value.length > 500) return false;
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
};

// Reads and checks the schedule fields from the body. typeField is interviewType or examType, label is used in
// the messages ("interview" / "practical exam"). `current` is the old item when changing one: anything not sent is
// copied from it (scheduledAt too only with keepTimeIfMissing). Options (the defaults are the Step 7 behaviour):
//   minLeadMinutes     how far in the future scheduledAt must be (0: just in the future)
//   requireTimezone    scheduledAt must end with Z or an offset
//   keepTimeIfMissing  no scheduledAt in the body keeps the current one (editing a service exam)
// Returns { <typeField>, scheduledAt, description, meetingUrl | location }.
const readSchedule = (body, typeField, label, current = {}, options = {}) => {
  const { minLeadMinutes = 0, requireTimezone = false, keepTimeIfMissing = false } = options;
  const type = body[typeField] ?? current[typeField];
  if (!ASSESSMENT_TYPES.includes(type)) throw new AppError(`${typeField} must be online or offline`, 400);

  let when;
  if (body.scheduledAt === undefined && keepTimeIfMissing && current.scheduledAt) {
    when = current.scheduledAt;
  } else {
    when = typeof body.scheduledAt === 'string' ? new Date(body.scheduledAt) : null;
    if (!when || Number.isNaN(when.getTime()) || (requireTimezone && !WITH_TIMEZONE.test(body.scheduledAt))) {
      throw new AppError(
        `scheduledAt must be a date and time${requireTimezone ? ' with a timezone' : ''}, for example 2026-12-01T10:00:00Z`,
        400
      );
    }
    if (minLeadMinutes && when.getTime() < Date.now() + minLeadMinutes * MINUTE) {
      throw new AppError(`scheduledAt must be at least ${minLeadMinutes} minutes in the future`, 400);
    }
    if (when.getTime() <= Date.now()) throw new AppError('scheduledAt must be in the future', 400);
    if (when.getTime() > Date.now() + MAX_DAYS_AHEAD * DAY) {
      throw new AppError(`scheduledAt must be within the next ${MAX_DAYS_AHEAD} days`, 400);
    }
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
exports.readSchedule = readSchedule;

// POST /provider-applications/:id/interviews and /exams: req.body becomes the checked schedule
exports.schedule = (typeField, label) =>
  validate((req) => {
    req.body = readSchedule(req.body, typeField, label);
  });

// PATCH /provider-applications/:id/(interviews|exams)/:itemId   { status?, result?, notes? }
// The rules that need the item itself (only once, completed after its time ...) are in assessmentService.js.
exports.update = validate((req) => {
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
  req.body = { status, result, notes };
});
