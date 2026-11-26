// The service catalog (Step 13, SCHEMA.md 4.11): the services providers can ask to offer. The owner or a
// super-admin creates and edits them; any staff with the 'services' permission reads them. Services are switched
// off, never deleted, and a change only affects what happens from now on (existing cards and accesses stay).
// The body is checked first by validators/catalogValidator.js; here: the professions, duplicates, the audit log.

const mongoose = require('mongoose');
const ServiceCatalog = require('../models/serviceCatalogModel');
const Profession = require('../models/professionModel');
const AppError = require('../utils/appError');
const paginate = require('../utils/paginate');
const escapeRegex = require('../utils/escapeRegex');
const auditService = require('./auditService');
const { CHANGED_MEANWHILE } = require('../constants');

const { trusted } = mongoose;

// Every profession must exist and be active (one query for all of them)
const checkProfessions = async (ids) => {
  const found = await Profession.find({ _id: trusted({ $in: ids }), isActive: true }).select('_id').lean();
  if (found.length !== ids.length) {
    const ok = new Set(found.map((p) => String(p._id)));
    const bad = ids.filter((id) => !ok.has(String(id)));
    throw new AppError(`professionIds: every profession must exist and be active (not usable: ${bad.join(', ')})`, 400);
  }
};

// The items with their professions { id, code, nameAr, nameEn } (one query for the whole page)
const withProfessions = async (items) => {
  const ids = [...new Set(items.flatMap((item) => item.professionIds.map(String)))];
  const professions = await Profession.find({ _id: trusted({ $in: ids }) }).select('code nameAr nameEn').lean();
  const byId = new Map(professions.map((p) => [String(p._id), { id: p._id, code: p.code, nameAr: p.nameAr, nameEn: p.nameEn }]));
  return items.map((item) => ({ ...item, professions: item.professionIds.map((id) => byId.get(String(id))).filter(Boolean) }));
};

const findItem = async (id) => {
  const item = await ServiceCatalog.findById(id);
  if (!item) throw new AppError('No service found with that ID', 404);
  return item;
};

const auditItem = (ctx, action, item) =>
  auditService.record(ctx, action, { target: item._id, targetModel: 'ServiceCatalog', meta: { code: item.code } });

// GET /service-catalog?professionId=&isActive=true|false|all&q=&page=&limit=   (newest first)
exports.list = async (query) => {
  const { page, limit, skip } = paginate(query);
  const filter = {};
  if (query.professionId !== undefined) filter.professionIds = query.professionId;
  if (query.isActive === 'true' || query.isActive === 'false') filter.isActive = query.isActive === 'true';
  const q = typeof query.q === 'string' ? query.q.trim() : '';
  if (q) {
    // a name prefix, Arabic or English; the text is escaped so it matches as plain text
    const prefix = trusted({ $regex: `^${escapeRegex(q)}`, $options: 'i' });
    filter.$or = [{ nameAr: prefix }, { nameEn: prefix }];
  }

  const [items, total] = await Promise.all([
    ServiceCatalog.find(filter).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit).lean(),
    ServiceCatalog.countDocuments(filter),
  ]);
  return { catalogItems: await withProfessions(items), total, page };
};

// GET /service-catalog/:id
exports.get = async (id) => {
  const item = await ServiceCatalog.findById(id).lean();
  if (!item) throw new AppError('No service found with that ID', 404);
  return (await withProfessions([item]))[0];
};

// POST /service-catalog   (a new service starts active)
exports.create = async (ctx, data) => {
  await checkProfessions(data.professionIds);
  let item;
  try {
    item = await ServiceCatalog.create(data);
  } catch (err) {
    if (err.code === 11000) throw new AppError('A service with this code already exists', 409);
    throw err;
  }
  await auditItem(ctx, 'catalog.created', item);
  return exports.get(item._id);
};

// PATCH /service-catalog/:id   (null removes priceReference or eligibility). The model checks the final
// result again, e.g. turning the exam on while the stored checklist is empty answers 400.
exports.update = async (ctx, id, changes) => {
  const item = await findItem(id);
  if (changes.professionIds) await checkProfessions(changes.professionIds);
  for (const [key, value] of Object.entries(changes)) item.set(key, value === null ? undefined : value);
  await item.save();

  await auditItem(ctx, 'catalog.updated', item);
  return exports.get(item._id);
};

// PATCH /service-catalog/:id/activate and /deactivate: one audited change each, only from the other state
const setActive = async (ctx, id, isActive) => {
  const item = await findItem(id);
  if (item.isActive === isActive) throw new AppError(`This service is already ${isActive ? 'active' : 'inactive'}`, 400);
  const updated = await ServiceCatalog.findOneAndUpdate(
    { _id: item._id, isActive: !isActive },
    { $set: { isActive } },
    { returnDocument: 'after' }
  );
  if (!updated) throw new AppError(CHANGED_MEANWHILE, 409);
  await auditItem(ctx, isActive ? 'catalog.activated' : 'catalog.deactivated', updated);
  return exports.get(updated._id);
};
exports.activate = (ctx, id) => setActive(ctx, id, true);
exports.deactivate = (ctx, id) => setActive(ctx, id, false);
