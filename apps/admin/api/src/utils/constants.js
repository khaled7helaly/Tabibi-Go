// Shared constants for staff roles, permissions and audit actions.
// ROLE_RANK decides who can manage whom: a higher number outranks a lower one.

const ROLE_RANK = { owner: 3, 'super-admin': 2, admin: 1 };

// ['owner', 'super-admin', 'admin']
const ROLES = Object.keys(ROLE_RANK);

// Session rules for each role (ADR-028). The CURRENT role in the database decides, not the role at login.
//   accessTokenMinutes: life of the access token (JWT). The frontend renews it with POST /auth/refresh.
//   idleMinutes: the session ends after this long without normal activity (a refresh alone does not count)
//   maxHours: the session ends this long after login, whatever happens. A refresh cannot extend it.
const SESSION_POLICY = {
  owner: { accessTokenMinutes: 5, idleMinutes: 15, maxHours: 8 },
  'super-admin': { accessTokenMinutes: 5, idleMinutes: 15, maxHours: 12 },
  admin: { accessTokenMinutes: 5, idleMinutes: 30, maxHours: 12 },
};
// Fail at startup (not at the first login) if a role was added without session rules
ROLES.forEach((role) => {
  if (!SESSION_POLICY[role]) throw new Error(`SESSION_POLICY has no rules for the role "${role}"`);
});

// Two-factor sign-in with an authenticator app (TOTP, RFC 6238, ADR-025): 6 digits, 30 seconds, SHA-1
const MFA = {
  issuer: 'Tabibi Go Admin', // the name the app shows next to the code
  challengeMinutes: 5, // time to type the code after a correct password
  setupMinutes: 10, // time to confirm the first code after starting the setup
  maxFailures: 5, // wrong codes in a row before the lock
  lockMinutes: 15,
  recoveryCodes: 10, // one-time codes for a lost phone
  // These roles get NO session without two-factor: the first login sets it up, and it cannot be turned off.
  // (ADR-025 asks it for every admin. Khaled chose owner + super-admin; admins may turn it on themselves.)
  requiredRoles: ['owner', 'super-admin'],
};
MFA.requiredRoles.forEach((role) => {
  if (!ROLES.includes(role)) throw new Error(`MFA.requiredRoles has an unknown role "${role}"`);
});

// Areas of the platform that can be opened for an account. The owner always has all of them.
// To add a new area, add its name here and nowhere else.
const PERMISSIONS = ['providers', 'patients', 'services', 'bookings', 'reports', 'balance', 'commission'];

// Everything we write to the audit log (see models/auditLogModel.js)
const AUDIT_ACTIONS = [
  'login.success',
  'login.failed',
  'login.locked',
  'login.mfa_challenge', // the password was right, the authenticator code was asked for
  'login.mfa_setup_required', // the password was right, but two-factor must be set up first
  'mfa.reset', // a higher role (or the owner script) turned someone's two-factor off
  'mfa.setup_started',
  'mfa.enabled',
  'mfa.disabled',
  'mfa.failed',
  'mfa.locked',
  'mfa.recovery_used',
  'mfa.recovery_regenerated',
  'password.changed',
  'logout',
  'logout.all',
  'session.revoked',
  'refresh.reuse_detected',
  'staff.created',
  'staff.role_changed',
  'staff.permissions_changed',
  'staff.deactivated',
  'staff.reactivated',
  'application.review_started',
  'application.interview_required',
  'application.approved',
  'application.rejected',
  'document.approved',
  'document.rejected',
  'interview.scheduled',
  'interview.updated',
  'interview.rescheduled',
  'exam.scheduled',
  'exam.updated',
  'exam.rescheduled',
];

// What an audit entry can point at (AuditLog.targetModel). Old entries without it point at Staff.
const AUDIT_TARGET_MODELS = ['Staff', 'ProviderApplication', 'ProviderDocument', 'Interview', 'PracticalExam'];

// ---- Providers (field values come from docs/database/provider-auth/SCHEMA.md) ----

// Client-side account roles (User.role)
const CLIENT_ROLES = ['patient', 'provider'];

// Provider application lifecycle. 'approved' and 'rejected' are added by us: SCHEMA.md has rejectionReason
// but no final statuses. Admins never see 'draft' (the provider has not submitted it yet).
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

module.exports = {
  ROLES,
  ROLE_RANK,
  SESSION_POLICY,
  MFA,
  PERMISSIONS,
  AUDIT_ACTIONS,
  AUDIT_TARGET_MODELS,
  CLIENT_ROLES,
  APPLICATION_STATUSES,
  DOCUMENT_STATUSES,
  ASSESSMENT_TYPES,
  ASSESSMENT_STATUSES,
  ASSESSMENT_RESULTS,
};
