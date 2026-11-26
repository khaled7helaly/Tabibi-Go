// Routes for the service catalog: /api/v1/service-catalog
// Reading needs the 'services' permission; creating, editing, activating and deactivating are for the owner and
// super-admins only.

const express = require('express');
const controller = require('../controllers/serviceCatalogController');
const { protect } = require('../middlewares/authenticate');
const { requirePermission, restrictTo } = require('../middlewares/authorize');
const catalogValidator = require('../validators/catalogValidator');
const { checkIdParam } = require('../validators/common');

const router = express.Router();
router.param('id', checkIdParam);

router.use(protect, requirePermission('services'));
const editors = restrictTo('owner', 'super-admin');

router.route('/').get(catalogValidator.list, controller.getAllItems).post(editors, catalogValidator.create, controller.createItem);
router.route('/:id').get(controller.getItem).patch(editors, catalogValidator.update, controller.updateItem);
router.patch('/:id/activate', editors, controller.activateItem);
router.patch('/:id/deactivate', editors, controller.deactivateItem);

module.exports = router;
