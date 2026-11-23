// Routes for managing staff accounts: /api/v1/staff
// Only the owner and super-admins get in, and every change asks for the current password again.

const express = require('express');
const staffController = require('../controllers/staffController');
const { protect } = require('../middlewares/authenticate');
const { restrictTo, reauthenticate } = require('../middlewares/authorize');
const { reauthLimiter } = require('../middlewares/rateLimiters');

const router = express.Router();

// Only the owner and super-admins may manage staff
router.use(protect, restrictTo('owner', 'super-admin'));

// Every change asks for the current password again (and limits wrong guesses)
const sensitive = [reauthLimiter, reauthenticate];

router.route('/').get(staffController.getAllStaff).post(sensitive, staffController.createStaff);
router.get('/:id', staffController.getStaff);
router.patch('/:id/permissions', sensitive, staffController.updatePermissions);
router.patch('/:id/role', sensitive, staffController.updateRole);
router.patch('/:id/deactivate', sensitive, staffController.deactivateStaff);
router.patch('/:id/reactivate', sensitive, staffController.reactivateStaff);
router.patch('/:id/mfa/reset', sensitive, staffController.resetMfa);

module.exports = router;
