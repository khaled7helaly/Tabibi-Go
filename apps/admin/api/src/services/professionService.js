// Professions (reference data): any logged-in staff reads them; the owner and super-admins create and edit them.
// A new profession is a new row, with no code change. Changing requiredDocumentTypes only affects applications that
// are not decided yet; deactivating a profession only hides it from new sign-ups (Client API).
// The input is checked first by validators/professionValidator.js.

const Profession = require('../models/professionModel');
const AppError = require('../utils/appError');
const auditService = require('./auditService');

// GET /professions?active=true|false|all   (small list: not paginated, sorted by nameEn)
exports.list = (active = 'all') => {
  const filter = active === 'all' ? {} : { isActive: active === 'true' };
  return Profession.find(filter).sort({ nameEn: 1, _id: 1 }).lean();
};

// GET /professions/:id
exports.get = async (id) => {
  const profession = await Profession.findById(id);
  if (!profession) throw new AppError('No profession found with that ID', 404);
  return profession;
};

// POST /professions   data: { code, nameAr, nameEn, requiredDocumentTypes }
exports.create = async (ctx, data) => {
  let profession;
  try {
    profession = await Profession.create(data);
  } catch (err) {
    if (err.code === 11000) throw new AppError('A profession with this code already exists', 409);
    throw err;
  }

  await auditService.record(ctx, 'profession.created', {
    target: profession._id,
    targetModel: 'Profession',
    meta: { code: profession.code },
  });
  return profession;
};

// PATCH /professions/:id   changes: any of { nameAr, nameEn, requiredDocumentTypes, isActive }. code never changes.
exports.update = async (ctx, id, changes) => {
  const existing = await exports.get(id);
  const profession = await Profession.findByIdAndUpdate(existing._id, changes, { returnDocument: 'after', runValidators: true });

  await auditService.record(ctx, 'profession.updated', {
    target: profession._id,
    targetModel: 'Profession',
    meta: { code: profession.code },
  });
  return profession;
};
