// Routes for reviewing provider applications: /api/v1/provider-applications
// Every route needs a valid login and the 'providers' permission (the owner always has it).
// Review actions do not ask for the password again: they are daily work, and each one is in the audit log.

const express = require('express');
const controller = require('../controllers/providerApplicationController');
const { interviews, exams } = require('../controllers/assessmentController');
const { protect } = require('../middlewares/authenticate');
const { requirePermission } = require('../middlewares/authorize');

const router = express.Router();

router.use(protect, requirePermission('providers'));

router.get('/', controller.getAllApplications);
router.get('/:id', controller.getApplication);

router.patch('/:id/start-review', controller.startReview);
router.patch('/:id/require-interview', controller.requireInterview);
router.patch('/:id/approve', controller.approveApplication);
router.patch('/:id/reject', controller.rejectApplication);

router.patch('/:id/documents/:docId/approve', controller.approveDocument);
router.patch('/:id/documents/:docId/reject', controller.rejectDocument);

// Interviews and practical exams (only while the application is interview_required)
router.post('/:id/interviews', interviews.schedule);
router.patch('/:id/interviews/:itemId', interviews.update);
router.post('/:id/interviews/:itemId/reschedule', interviews.reschedule);

router.post('/:id/exams', exams.schedule);
router.patch('/:id/exams/:itemId', exams.update);
router.post('/:id/exams/:itemId/reschedule', exams.reschedule);

module.exports = router;
