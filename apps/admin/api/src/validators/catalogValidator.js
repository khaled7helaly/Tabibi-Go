// Request checks for /service-catalog. validateCatalogBody is the ONE function POST and PATCH share: it returns the
// clean object (trimmed strings, sorted durations, unknown keys dropped) or throws a 400 that names the field.
// Whether the professions exist and are active needs the database: serviceCatalogService.js checks it.

const AppError = require('../utils/appError');
const pick = require('../utils/pick');
const { isId } = require('../utils/objectId');
const { validate } = require('./common');

const EDITABLE = [
  'nameAr',
  'nameEn',
  'descriptionAr',
  'descriptionEn',
  'professionIds',
  'requiresPracticalExam',
  'practicalChecklist',
  'requirements',
  'durationOptions',
  'priceReference',
  'eligibility',
];

const fail = (message) => {
  throw new AppError(message, 400);
};
// at most `places` decimals, without floating-point surprises (0.1 * 100 is 10.000000000000002)
const hasDecimals = (n, places) => Math.abs(Math.round(n * 10 ** places) - n * 10 ** places) < 1e-9;
const isNumber = (n) => typeof n === 'number' && Number.isFinite(n);

const text = (value, field, min, max) => {
  if (typeof value !== 'string' || value.trim().length < min || value.trim().length > max) {
    fail(min ? `${field} must be ${min} to ${max} characters` : `${field} must be text, up to ${max} characters`);
  }
  return value.trim();
};

const textList = (value, field, { minItems, maxItems, minLength, maxLength }) => {
  if (!Array.isArray(value) || value.length < minItems || value.length > maxItems) {
    fail(`${field} must have ${minItems} to ${maxItems} items`);
  }
  return value.map((item) => {
    if (typeof item !== 'string' || item.trim().length < minLength || item.trim().length > maxLength) {
      fail(`every ${field} item must be ${minLength} to ${maxLength} characters`);
    }
    return item.trim();
  });
};

const professionIds = (value) => {
  if (!Array.isArray(value) || value.length < 1 || value.length > 5 || !value.every(isId) || new Set(value).size !== value.length) {
    fail('professionIds must be 1 to 5 different profession ids');
  }
  return value;
};

const durationOptions = (value) => {
  const ok =
    Array.isArray(value) &&
    value.length >= 1 &&
    value.length <= 6 &&
    new Set(value).size === value.length &&
    value.every((n) => Number.isInteger(n) && n >= 15 && n <= 480 && n % 5 === 0);
  if (!ok) fail('durationOptions must be 1 to 6 different whole minutes from 15 to 480, each a multiple of 5');
  return [...value].sort((a, b) => a - b);
};

// null removes it
const priceReference = (value) => {
  if (value === null) return null;
  const ok =
    value &&
    typeof value === 'object' &&
    isNumber(value.min) &&
    isNumber(value.max) &&
    hasDecimals(value.min, 2) &&
    hasDecimals(value.max, 2) &&
    value.min > 0 &&
    value.min <= value.max &&
    value.max <= 100000;
  if (!ok) fail('priceReference must be { min, max } in EGP with 0 < min <= max <= 100000 and at most 2 decimals (or null)');
  return { min: value.min, max: value.max };
};

// null removes it. Both limits are optional, but at least one must be sent.
const eligibility = (value) => {
  if (value === null) return null;
  const rating = (n) => n === undefined || (isNumber(n) && n >= 0 && n <= 5 && hasDecimals(n, 1));
  const ok =
    value &&
    typeof value === 'object' &&
    (value.minRating !== undefined || value.maxRating !== undefined) &&
    rating(value.minRating) &&
    rating(value.maxRating) &&
    (value.minRating === undefined || value.maxRating === undefined || value.minRating < value.maxRating);
  if (!ok) {
    fail('eligibility must be { minRating, maxRating }: each 0 to 5 with at most one decimal, minRating below maxRating (or null)');
  }
  return pick(value, 'minRating', 'maxRating');
};

// Returns the clean object. partial (PATCH): only the fields that were sent; otherwise (POST) the required ones too.
const validateCatalogBody = (body, { partial }) => {
  const input = pick(body, ...(partial ? EDITABLE : ['code', ...EDITABLE]));
  const out = {};

  if (!partial) {
    if (typeof input.code !== 'string' || !/^[a-z0-9][a-z0-9_-]{2,39}$/.test(input.code)) {
      fail('code must be 3 to 40 characters: lowercase letters, digits, - or _, starting with a letter or a digit');
    }
    out.code = input.code;
  }
  const has = (key) => input[key] !== undefined;
  const required = (key) => !partial || has(key);

  if (required('nameAr')) out.nameAr = text(input.nameAr, 'nameAr', 3, 100);
  if (required('nameEn')) out.nameEn = text(input.nameEn, 'nameEn', 3, 100);
  if (has('descriptionAr')) out.descriptionAr = text(input.descriptionAr, 'descriptionAr', 0, 1000);
  if (has('descriptionEn')) out.descriptionEn = text(input.descriptionEn, 'descriptionEn', 0, 1000);
  if (required('professionIds')) out.professionIds = professionIds(input.professionIds);

  if (has('requiresPracticalExam')) {
    if (typeof input.requiresPracticalExam !== 'boolean') fail('requiresPracticalExam must be true or false');
    out.requiresPracticalExam = input.requiresPracticalExam;
  }
  // The checklist needs 1 to 15 items when the exam is required (the default on create). On PATCH without
  // requiresPracticalExam the stored value decides: the model checks the final result (serviceCatalogService.update).
  if (required('practicalChecklist')) {
    const examRequired = out.requiresPracticalExam ?? !partial;
    out.practicalChecklist = textList(input.practicalChecklist ?? [], 'practicalChecklist', {
      minItems: examRequired ? 1 : 0,
      maxItems: 15,
      minLength: 3,
      maxLength: 200,
    });
  }
  if (has('requirements')) {
    out.requirements = textList(input.requirements, 'requirements', { minItems: 0, maxItems: 10, minLength: 1, maxLength: 200 });
  }
  if (required('durationOptions')) out.durationOptions = durationOptions(input.durationOptions);
  if (has('priceReference')) out.priceReference = priceReference(input.priceReference);
  if (has('eligibility')) out.eligibility = eligibility(input.eligibility);
  return out;
};
exports.validateCatalogBody = validateCatalogBody;

// GET /service-catalog?professionId=&isActive=true|false|all&q=&page=&limit=
exports.list = validate((req) => {
  const { professionId, isActive = 'all', q } = req.query;
  if (professionId !== undefined && !isId(professionId)) fail('professionId must be a valid id');
  if (!['true', 'false', 'all'].includes(isActive)) fail('isActive must be true, false or all');
  if (q !== undefined && (typeof q !== 'string' || q.trim().length > 50)) fail('q must be text, up to 50 characters');
});

// POST /service-catalog (isActive is never accepted: a new service starts active)
exports.create = validate((req) => {
  req.body = validateCatalogBody(req.body, { partial: false });
});

// PATCH /service-catalog/:id (code never changes; isActive only through /activate and /deactivate)
exports.update = validate((req) => {
  if (req.body.code !== undefined) fail('code cannot be changed');
  const changes = validateCatalogBody(req.body, { partial: true });
  if (!Object.keys(changes).length) fail(`Send at least one of: ${EDITABLE.join(', ')}`);
  req.body = changes;
});
