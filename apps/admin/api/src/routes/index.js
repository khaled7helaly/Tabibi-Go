// Every endpoint of the API under /api/v1 (app.js mounts this router). A new feature adds ONE line here.

const express = require('express');
const healthController = require('../controllers/healthController');
const authRoutes = require('./authRoutes');
const staffRoutes = require('./staffRoutes');
const auditRoutes = require('./auditRoutes');
const providerApplicationRoutes = require('./providerApplicationRoutes');
const professionRoutes = require('./professionRoutes');
const dashboardRoutes = require('./dashboardRoutes');
const patientVerificationRoutes = require('./patientVerificationRoutes');
const patientRoutes = require('./patientRoutes');
const serviceCatalogRoutes = require('./serviceCatalogRoutes');
const serviceAccessRoutes = require('./serviceAccessRoutes');
const serviceCardRoutes = require('./serviceCardRoutes');
const balanceRoutes = require('./balanceRoutes');
const commissionRoutes = require('./commissionRoutes');
const bookingRoutes = require('./bookingRoutes');
const reportRoutes = require('./reportRoutes');

const router = express.Router();

router.get('/health', healthController.getHealth);
router.use('/auth', authRoutes);
router.use('/staff', staffRoutes);
router.use('/audit-logs', auditRoutes);
router.use('/provider-applications', providerApplicationRoutes);
router.use('/professions', professionRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/patient-verifications', patientVerificationRoutes);
router.use('/patients', patientRoutes);
router.use('/service-catalog', serviceCatalogRoutes);
router.use('/service-accesses', serviceAccessRoutes);
router.use('/service-cards', serviceCardRoutes);
router.use('/balance', balanceRoutes);
router.use('/commission', commissionRoutes);
router.use('/bookings', bookingRoutes);
router.use('/reports', reportRoutes);

module.exports = router;
