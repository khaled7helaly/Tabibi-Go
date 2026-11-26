// The shared database contract: docs/database/SCHEMA.md. Its enums are copied here EXACTLY (section 3),
// because the Client API writes the same collections. Change them only together with SCHEMA.md.

// The version at the top of SCHEMA.md. GET /api/v1/health shows it.
const SCHEMA_VERSION = 2;

// Client-side account roles (users.role)
const USER_ROLES = ['patient', 'provider'];

// Patients (patientprofiles.gender and identityStatus, patientverifications.status), SCHEMA.md 5.3
const GENDERS = ['male', 'female'];
const IDENTITY_STATUSES = ['none', 'pending', 'verified', 'rejected'];
const VERIFICATION_STATUSES = ['pending', 'verified', 'rejected'];

// Provider documents (providerdocuments.documentType)
const DOCUMENT_TYPES = [
  'national_id',
  'degree',
  'internship',
  'license',
  'syndicate_card',
  'bls',
  'experience',
  'certificate',
  'other',
];

// In-app notifications (notifications.type and notifications.entityType)
const NOTIFICATION_TYPES = [
  'booking_confirmed', 'booking_rejected', 'booking_cancelled', 'booking_upcoming', 'booking_completed',
  'booking_reminder', 'booking_no_answer', 'booking_insufficient_balance', 'time_proposed', 'time_proposal_expired',
  'offer_received', 'offer_accepted', 'offer_rejected', 'request_expired', 'request_cancelled', 'request_reopened',
  'service_access_requested', 'assessment_scheduled', 'assessment_result', 'service_approved', 'service_rejected',
  'service_revoked', 'application_decision', 'document_rejected', 'patient_verification_reviewed', 'balance_low',
  'balance_negative', 'top_up_recorded', 'top_up_rejected', 'balance_adjusted',
];
const NOTIFICATION_ENTITY_TYPES = [
  'booking', 'service', 'service_access', 'service_request', 'offer', 'assessment', 'provider_application',
  'provider_document', 'patient_verification', 'bank_topup',
];

// Provider application lifecycle (SCHEMA.md 5.1). Admins never see 'draft' (the provider has not submitted it yet).
const APPLICATION_STATUSES = [
  'draft',
  'submitted',
  'under_review',
  'interview_required',
  'approved',
  'rejected',
];

// Each document is reviewed on its own
const DOCUMENT_STATUSES = ['pending', 'approved', 'rejected'];

// Shared by interviews and practical exams
const ASSESSMENT_TYPES = ['online', 'offline'];
const ASSESSMENT_STATUSES = ['scheduled', 'completed', 'cancelled', 'rescheduled'];
const ASSESSMENT_RESULTS = ['pending', 'passed', 'failed'];

// Provider service access (providerserviceaccesses.status, SCHEMA.md 5.4) and the service card (services, 5.5)
const ACCESS_STATUSES = ['requested', 'in_assessment', 'approved', 'rejected', 'revoked'];
const SERVICE_STATUSES = ['draft', 'published', 'unpublished'];
const DELIVERY_MODES = ['home_visit'];

// Money (SCHEMA.md 4.16 to 4.18): ledger entry types, bank top-up states, platform setting keys
const LEDGER_TYPES = ['welcome_credit', 'top_up', 'commission', 'adjustment'];
const TOPUP_STATUSES = ['pending', 'recorded', 'rejected'];
const SETTING_KEYS = ['commission_rate'];

// Bookings (SCHEMA.md 4.14 and 5.7): the Admin API only reads them
const BOOKING_SOURCES = ['service', 'request'];
const BOOKING_STATUSES = [
  'pending_provider',
  'confirmed',
  'upcoming',
  'in_progress',
  'completed',
  'rated',
  'provider_rejected',
  'cancelled',
];
const PAYMENT_METHODS = ['cash'];
const PAYMENT_STATUSES = ['unpaid', 'paid_cash'];
const CANCELLED_BY = ['patient', 'provider', 'system'];

module.exports = {
  SCHEMA_VERSION,
  USER_ROLES,
  GENDERS,
  IDENTITY_STATUSES,
  VERIFICATION_STATUSES,
  DOCUMENT_TYPES,
  NOTIFICATION_TYPES,
  NOTIFICATION_ENTITY_TYPES,
  APPLICATION_STATUSES,
  DOCUMENT_STATUSES,
  ASSESSMENT_TYPES,
  ASSESSMENT_STATUSES,
  ASSESSMENT_RESULTS,
  ACCESS_STATUSES,
  SERVICE_STATUSES,
  DELIVERY_MODES,
  LEDGER_TYPES,
  TOPUP_STATUSES,
  SETTING_KEYS,
  BOOKING_SOURCES,
  BOOKING_STATUSES,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
  CANCELLED_BY,
};
