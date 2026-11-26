// Professions over HTTP: any logged-in staff reads them; the owner and super-admins create and edit them.
// The input is checked by validators/professionValidator.js; the rules live in services/professionService.js.

const catchAsync = require('../utils/catchAsync');
const requestContext = require('../utils/requestContext');
const professionService = require('../services/professionService');

const sendProfession = (res, statusCode, profession) => {
  res.status(statusCode).json({ status: 'success', data: { profession } });
};

// GET /professions?active=true|false|all   (small list: not paginated, sorted by nameEn)
exports.getAllProfessions = catchAsync(async (req, res) => {
  const professions = await professionService.list(req.query.active);
  res.status(200).json({ status: 'success', results: professions.length, total: professions.length, data: { professions } });
});

// GET /professions/:id
exports.getProfession = catchAsync(async (req, res) => {
  sendProfession(res, 200, await professionService.get(req.params.id));
});

// POST /professions   body: { code, nameAr, nameEn, requiredDocumentTypes }
exports.createProfession = catchAsync(async (req, res) => {
  sendProfession(res, 201, await professionService.create(requestContext(req), req.body));
});

// PATCH /professions/:id   body (at least one): { nameAr, nameEn, requiredDocumentTypes, isActive }. code never changes.
exports.updateProfession = catchAsync(async (req, res) => {
  sendProfession(res, 200, await professionService.update(requestContext(req), req.params.id, req.body));
});
