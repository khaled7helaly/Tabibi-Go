// Request checks for /provider-applications: queue filters, rejection reasons, and provider profile edits.

const AppError = require('../utils/appError');
const { isId } = require('../utils/objectId');
const { validate, readReason } = require('./common');
const { APPLICATION_STATUSES } = require('../constants');

// Statuses an admin may filter by (everything except draft: a draft is not submitted yet)
const VISIBLE_STATUSES = APPLICATION_STATUSES.filter((status) => status !== 'draft');
const HH_MM = /^([01]\d|2[0-3]):[0-5]\d$/;
const PROFILE_FIELDS = [
  'fullName',
  'bio',
  'yearsOfExperience',
  'education',
  'certifications',
  'serviceArea',
  'availability',
];

const isPlainObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const readText = (value, field, { required = false, max = 200 } = {}) => {
  if (value === undefined && !required) return undefined;
  if (typeof value !== 'string') throw new AppError(`${field} must be text`, 400);
  const text = value.trim();
  if (required && !text) throw new AppError(`${field} is required`, 400);
  if (text.length > max) throw new AppError(`${field} must be ${max} characters or fewer`, 400);
  return text;
};

const readYear = (value, field) => {
  if (value === undefined) return undefined;
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1900 || value > new Date().getFullYear()) {
    throw new AppError(`${field} must be a year between 1900 and ${new Date().getFullYear()}`, 400);
  }
  return value;
};

const readCredentials = (value, kind) => {
  if (value === undefined) return undefined;
  if (!Array.isArray(value) || value.length > 20) {
    throw new AppError(`${kind} must be a list of up to 20 entries`, 400);
  }
  return value.map((entry, index) => {
    if (!isPlainObject(entry)) throw new AppError(`${kind}.${index} must be an object`, 400);
    const allowed = kind === 'education' ? ['degree', 'institution', 'year'] : ['name', 'issuer', 'year'];
    if (Object.keys(entry).some((key) => !allowed.includes(key))) {
      throw new AppError(`${kind}.${index} contains unsupported fields`, 400);
    }
    const label = kind === 'education' ? 'degree' : 'name';
    const issuer = kind === 'education' ? 'institution' : 'issuer';
    return {
      [label]: readText(entry[label], `${kind}.${index}.${label}`, { required: true }),
      [issuer]: readText(entry[issuer], `${kind}.${index}.${issuer}`) ?? '',
      year: readYear(entry.year, `${kind}.${index}.year`),
    };
  });
};

const readServiceArea = (value) => {
  if (value === undefined) return undefined;
  if (!isPlainObject(value)) throw new AppError('serviceArea must be an object', 400);
  if (Object.keys(value).some((key) => !['governorates', 'radiusKm'].includes(key))) {
    throw new AppError('serviceArea contains unsupported fields', 400);
  }
  const area = {};
  if (value.governorates !== undefined) {
    if (!Array.isArray(value.governorates) || value.governorates.length > 50) {
      throw new AppError('serviceArea.governorates must be a list of up to 50 names', 400);
    }
    const governorates = value.governorates.map((name, index) =>
      readText(name, `serviceArea.governorates.${index}`, { required: true, max: 100 })
    );
    if (new Set(governorates).size !== governorates.length) {
      throw new AppError('serviceArea.governorates must be unique', 400);
    }
    area.governorates = governorates;
  }
  if (value.radiusKm !== undefined) {
    const radius = value.radiusKm;
    if (typeof radius !== 'number' || !Number.isFinite(radius) || radius < 0 || radius > 500) {
      throw new AppError('serviceArea.radiusKm must be between 0 and 500', 400);
    }
    area.radiusKm = radius;
  }
  return area;
};

const readAvailability = (value) => {
  if (value === undefined) return undefined;
  if (!isPlainObject(value)) throw new AppError('availability must be an object', 400);
  if (Object.keys(value).some((key) => key !== 'weeklySlots')) {
    throw new AppError('availability contains unsupported fields', 400);
  }
  if (value.weeklySlots === undefined) return {};
  if (!Array.isArray(value.weeklySlots) || value.weeklySlots.length > 50) {
    throw new AppError('availability.weeklySlots must be a list of up to 50 slots', 400);
  }
  const slots = value.weeklySlots.map((slot, index) => {
    if (!isPlainObject(slot) || Object.keys(slot).some((key) => !['day', 'from', 'to'].includes(key))) {
      throw new AppError(`availability.weeklySlots.${index} contains unsupported fields`, 400);
    }
    const day = slot.day;
    if (typeof day !== 'number' || !Number.isInteger(day) || day < 0 || day > 6) {
      throw new AppError(`availability.weeklySlots.${index}.day must be between 0 and 6`, 400);
    }
    if (typeof slot.from !== 'string' || typeof slot.to !== 'string' ||
        !HH_MM.test(slot.from) || !HH_MM.test(slot.to) || slot.from >= slot.to) {
      throw new AppError(`availability.weeklySlots.${index} needs a valid from/to time range`, 400);
    }
    return { day, from: slot.from, to: slot.to };
  });
  const sorted = [...slots].sort((a, b) => a.day - b.day || a.from.localeCompare(b.from));
  for (let index = 1; index < sorted.length; index += 1) {
    if (sorted[index].day === sorted[index - 1].day && sorted[index].from < sorted[index - 1].to) {
      throw new AppError('Availability slots on the same day cannot overlap', 400);
    }
  }
  return { weeklySlots: slots };
};

// GET /provider-applications?status=&professionId=
exports.list = validate((req) => {
  const status = req.query.status ?? 'all';
  if (status !== 'all' && !VISIBLE_STATUSES.includes(status)) {
    throw new AppError(`status must be all or one of: ${VISIBLE_STATUSES.join(', ')}`, 400);
  }
  if (req.query.professionId !== undefined && !isId(req.query.professionId)) {
    throw new AppError('professionId must be a valid id', 400);
  }
});

// PATCH .../reject   { rejectionReason }: 5 to 500 characters (the provider will read it)
exports.reject = validate((req) => {
  req.body = { rejectionReason: readReason(req.body.rejectionReason) };
});

// PATCH .../:id/provider   { updatedAt, fullName?, bio?, yearsOfExperience?, education?, certifications?, serviceArea?, availability? }
// Only professional profile fields are writable. Account, approval, rating, balance, and location coordinates stay protected.
exports.updateProvider = validate((req) => {
  if (!isPlainObject(req.body)) throw new AppError('Request body must be an object', 400);
  if (Object.keys(req.body).some((key) => !['updatedAt', ...PROFILE_FIELDS].includes(key))) {
    throw new AppError('Request contains unsupported provider profile fields', 400);
  }
  if (PROFILE_FIELDS.every((field) => req.body[field] === undefined)) {
    throw new AppError('Send at least one provider profile field to update', 400);
  }
  const updatedAt = typeof req.body.updatedAt === 'string' ? new Date(req.body.updatedAt) : null;
  if (!updatedAt || Number.isNaN(updatedAt.getTime())) {
    throw new AppError('updatedAt is required and must be a valid date', 400);
  }

  const profile = {};
  if (req.body.fullName !== undefined) {
    profile.fullName = readText(req.body.fullName, 'fullName', { required: true, max: 150 });
  }
  if (req.body.bio !== undefined) profile.bio = readText(req.body.bio, 'bio', { max: 1000 }) ?? '';
  if (req.body.yearsOfExperience !== undefined) {
    const years = req.body.yearsOfExperience;
    if (typeof years !== 'number' || !Number.isInteger(years) || years < 0 || years > 60) {
      throw new AppError('yearsOfExperience must be a whole number between 0 and 60', 400);
    }
    profile.yearsOfExperience = years;
  }
  if (req.body.education !== undefined) profile.education = readCredentials(req.body.education, 'education');
  if (req.body.certifications !== undefined) {
    profile.certifications = readCredentials(req.body.certifications, 'certifications');
  }
  if (req.body.serviceArea !== undefined) {
    const serviceArea = readServiceArea(req.body.serviceArea);
    if (serviceArea && Object.keys(serviceArea).length > 0) profile.serviceArea = serviceArea;
  }
  if (req.body.availability !== undefined) {
    const availability = readAvailability(req.body.availability);
    if (availability && Object.keys(availability).length > 0) profile.availability = availability;
  }
  if (Object.keys(profile).length === 0) {
    throw new AppError('Send at least one provider profile field to update', 400);
  }

  req.body = { updatedAt, ...profile };
});
