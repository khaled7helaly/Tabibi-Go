// Registers every model once (app.js requires this file first), so populate() always finds the model a field
// points at, whichever route runs first. Services still require the model files they use directly.

module.exports = {
  Staff: require('./staffModel'),
  Session: require('./sessionModel'),
  MfaCredential: require('./mfaCredentialModel'),
  AuditLog: require('./auditLogModel'),
  User: require('./userModel'),
  Profession: require('./professionModel'),
  ProviderProfile: require('./providerProfileModel'),
  ProviderApplication: require('./providerApplicationModel'),
  ProviderDocument: require('./providerDocumentModel'),
  Interview: require('./interviewModel'),
  PracticalExam: require('./practicalExamModel'),
  Notification: require('./notificationModel'),
  PatientProfile: require('./patientProfileModel'),
  PatientVerification: require('./patientVerificationModel'),
  ServiceCatalog: require('./serviceCatalogModel'),
  ProviderServiceAccess: require('./providerServiceAccessModel'),
  Service: require('./serviceModel'),
  LedgerEntry: require('./ledgerEntryModel'),
  BankTopup: require('./bankTopupModel'),
  PlatformSetting: require('./platformSettingModel'),
  Booking: require('./bookingModel'),
};
