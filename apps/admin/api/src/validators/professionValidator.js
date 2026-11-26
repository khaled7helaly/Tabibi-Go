// Request checks for /professions: the list filter, a new profession and a change. After them req.body holds only
// the allowed, cleaned fields. A duplicate code needs the database: professionService.js answers 409.

const AppError = require('../utils/appError');
const pick = require('../utils/pick');
const { validate } = require('./common');
const { DOCUMENT_TYPES } = require('../constants');

const checkName = (value, field) => {
  const name = typeof value === 'string' ? value.trim() : '';
  if (name.length < 2 || name.length > 60) throw new AppError(`${field} must be 2 to 60 characters`, 400);
  return name;
};

const checkDocumentTypes = (value) => {
  if (
    !Array.isArray(value) ||
    value.length < 1 ||
    value.length > 9 ||
    !value.every((type) => DOCUMENT_TYPES.includes(type)) ||
    new Set(value).size !== value.length
  ) {
    throw new AppError(`requiredDocumentTypes must be 1 to 9 different values of: ${DOCUMENT_TYPES.join(', ')}`, 400);
  }
  if (!value.includes('national_id')) throw new AppError('requiredDocumentTypes must include national_id', 400);
  return value;
};

// GET /professions?active=true|false|all
exports.list = validate((req) => {
  if (!['true', 'false', 'all'].includes(req.query.active ?? 'all')) {
    throw new AppError('active must be true, false or all', 400);
  }
});

// POST /professions   { code, nameAr, nameEn, requiredDocumentTypes }
exports.create = validate((req) => {
  const body = pick(req.body, 'code', 'nameAr', 'nameEn', 'requiredDocumentTypes');
  if (typeof body.code !== 'string' || !/^[a-z0-9_]{3,30}$/.test(body.code)) {
    throw new AppError('code must be 3 to 30 lowercase letters, digits or underscores', 400);
  }
  req.body = {
    code: body.code,
    nameAr: checkName(body.nameAr, 'nameAr'),
    nameEn: checkName(body.nameEn, 'nameEn'),
    requiredDocumentTypes: checkDocumentTypes(body.requiredDocumentTypes),
  };
});

// PATCH /professions/:id   at least one of { nameAr, nameEn, requiredDocumentTypes, isActive }. code never changes.
exports.update = validate((req) => {
  if (req.body.code !== undefined) throw new AppError('code cannot be changed', 400);
  const body = pick(req.body, 'nameAr', 'nameEn', 'requiredDocumentTypes', 'isActive');
  if (!Object.keys(body).length) {
    throw new AppError('Send at least one of: nameAr, nameEn, requiredDocumentTypes, isActive', 400);
  }

  const changes = {};
  if (body.nameAr !== undefined) changes.nameAr = checkName(body.nameAr, 'nameAr');
  if (body.nameEn !== undefined) changes.nameEn = checkName(body.nameEn, 'nameEn');
  if (body.requiredDocumentTypes !== undefined) changes.requiredDocumentTypes = checkDocumentTypes(body.requiredDocumentTypes);
  if (body.isActive !== undefined) {
    if (typeof body.isActive !== 'boolean') throw new AppError('isActive must be true or false', 400);
    changes.isActive = body.isActive;
  }
  req.body = changes;
});
