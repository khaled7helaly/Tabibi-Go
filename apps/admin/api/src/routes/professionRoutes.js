// Routes for professions: /api/v1/professions
// Any logged-in staff can read them; only the owner and super-admins create or edit them.

const express = require('express');
const controller = require('../controllers/professionController');
const { protect } = require('../middlewares/authenticate');
const { restrictTo } = require('../middlewares/authorize');
const professionValidator = require('../validators/professionValidator');
const { checkIdParam } = require('../validators/common');

const router = express.Router();
router.param('id', checkIdParam);

router.use(protect);
const editors = restrictTo('owner', 'super-admin');

router
  .route('/')
  .get(professionValidator.list, controller.getAllProfessions)
  .post(editors, professionValidator.create, controller.createProfession);
router
  .route('/:id')
  .get(controller.getProfession)
  .patch(editors, professionValidator.update, controller.updateProfession);

module.exports = router;
