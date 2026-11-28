const assert = require('node:assert/strict');

const API_ROOT = 'D:/Khaled-Projects/tabibi-go/apps/admin/api';
const mongoose = require(`${API_ROOT}/node_modules/mongoose`);
const { loadEnv } = require(`${API_ROOT}/src/config/env`);
const { runWithDatabase } = require(`${API_ROOT}/src/config/database`);
const User = require(`${API_ROOT}/src/models/userModel`);
const Profession = require(`${API_ROOT}/src/models/professionModel`);
const ProviderProfile = require(`${API_ROOT}/src/models/providerProfileModel`);
const ProviderApplication = require(`${API_ROOT}/src/models/providerApplicationModel`);
const Staff = require(`${API_ROOT}/src/models/staffModel`);
const Session = require(`${API_ROOT}/src/models/sessionModel`);
const AuditLog = require(`${API_ROOT}/src/models/auditLogModel`);

loadEnv();

const BASE_URL = 'http://127.0.0.1:3000/api/v1';
const QA_USER_EMAIL = 'qa-provider-profile@tabibigo.test';
const QA_USER_PHONE = '+201000000901';
const QA_NO_PROVIDER_EMAIL = 'qa-no-provider@tabibigo.test';
const QA_NO_PROVIDER_PASSWORD = 'QaNoProvider12345!';
const QA_ADMIN_EMAIL = 'qa-admin@tabibigo.test';
const QA_ADMIN_PASSWORD = 'QaAdmin12345!';

async function request(path, { method = 'GET', token, body } = {}) {
  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  return { status: response.status, data };
}

async function login(email, password) {
  const result = await request('/auth/login', {
    method: 'POST',
    body: { email, password },
  });
  assert.equal(result.status, 200, `Login failed for ${email}: ${JSON.stringify(result.data)}`);
  assert.equal(typeof result.data.token, 'string');
  return result.data.token;
}

async function findQaRecords() {
  const user = await User.findOne({ email: QA_USER_EMAIL });
  if (!user) return { user: null, profile: null, application: null };
  const profile = await ProviderProfile.findOne({ userId: user._id });
  const application = profile
    ? await ProviderApplication.findOne({ providerId: profile._id })
    : null;
  return { user, profile, application };
}

async function setup() {
  await runWithDatabase('QA provider setup', async () => {
    const existing = await findQaRecords();
    if (existing.application) await ProviderApplication.deleteOne({ _id: existing.application._id });
    if (existing.profile) await ProviderProfile.deleteOne({ _id: existing.profile._id });
    if (existing.user) await User.deleteOne({ _id: existing.user._id });

    const noProvider = await Staff.findOne({ email: QA_NO_PROVIDER_EMAIL });
    if (noProvider) {
      await Session.deleteMany({ staff: noProvider._id });
      await Staff.deleteOne({ _id: noProvider._id });
    }

    const profession = await Profession.findOne({ isActive: true }).sort({ code: 1 });
    assert.ok(profession, 'No active profession is available for QA setup');

    const user = await User.create({
      role: 'provider',
      phone: QA_USER_PHONE,
      email: QA_USER_EMAIL,
      phoneVerified: true,
      isActive: true,
    });
    const profile = await ProviderProfile.create({
      userId: user._id,
      professionId: profession._id,
      fullName: 'QA Provider Profile',
      bio: 'QA baseline biography',
      yearsOfExperience: 4,
      education: [{ degree: 'QA Degree', institution: 'QA Institution', year: 2020 }],
      certifications: [{ name: 'QA Certification', issuer: 'QA Issuer', year: 2021 }],
      serviceArea: { governorates: ['QA Governorate'], radiusKm: 10 },
      availability: { weeklySlots: [{ day: 0, from: '09:00', to: '17:00' }] },
    });
    const application = await ProviderApplication.create({
      providerId: profile._id,
      professionId: profession._id,
      status: 'submitted',
      submittedAt: new Date(),
    });
    const noProviderStaff = await Staff.create({
      name: 'QA No Provider',
      email: QA_NO_PROVIDER_EMAIL,
      password: QA_NO_PROVIDER_PASSWORD,
      passwordConfirm: QA_NO_PROVIDER_PASSWORD,
      role: 'admin',
      permissions: ['patients'],
    });

    console.log(JSON.stringify({
      setup: 'ok',
      database: mongoose.connection.name,
      professionId: String(profession._id),
      userId: String(user._id),
      providerId: String(profile._id),
      applicationId: String(application._id),
      noProviderStaffId: String(noProviderStaff._id),
    }, null, 2));
  });
}

async function verify() {
  await runWithDatabase('QA provider API verification', async () => {
    const records = await findQaRecords();
    assert.ok(records.user && records.profile && records.application, 'Run setup first');

    const adminToken = await login(QA_ADMIN_EMAIL, QA_ADMIN_PASSWORD);
    const applicationId = String(records.application._id);
    const providerId = String(records.profile._id);
    const professionId = String(records.profile.professionId);
    const detailPath = `/provider-applications/${applicationId}`;
    const updatePath = `${detailPath}/provider`;

    const unauthenticated = await request(updatePath, {
      method: 'PATCH',
      body: { updatedAt: records.profile.updatedAt.toISOString(), fullName: 'QA Unauthorized' },
    });
    assert.equal(unauthenticated.status, 401);

    const initialDetail = await request(detailPath, { token: adminToken });
    assert.equal(initialDetail.status, 200);
    assert.equal(initialDetail.data.data.provider.id, providerId);
    const initialUpdatedAt = initialDetail.data.data.provider.updatedAt;

    const invalidPayloads = [
      { yearsOfExperience: '3' },
      { yearsOfExperience: null },
      { serviceArea: { radiusKm: '12' } },
      { serviceArea: { governorates: ['QA Governorate', 'QA Governorate'] } },
      { availability: { weeklySlots: [{ day: '0', from: '09:00', to: '17:00' }] } },
      { education: [{ degree: 'QA Degree', year: '2020' }] },
      { balance: 1 },
      { serviceArea: {} },
    ];
    for (const payload of invalidPayloads) {
      const result = await request(updatePath, {
        method: 'PATCH',
        token: adminToken,
        body: { updatedAt: initialUpdatedAt, ...payload },
      });
      assert.equal(result.status, 400, `Expected 400 for ${JSON.stringify(payload)}`);
    }

    const afterInvalid = await ProviderProfile.findById(providerId).lean();
    assert.equal(afterInvalid.fullName, 'QA Provider Profile');
    assert.equal(afterInvalid.updatedAt.toISOString(), initialUpdatedAt);

    const partial = await request(updatePath, {
      method: 'PATCH',
      token: adminToken,
      body: { updatedAt: initialUpdatedAt, serviceArea: { radiusKm: 24.5 } },
    });
    assert.equal(partial.status, 200, JSON.stringify(partial.data));
    assert.equal(partial.data.data.provider.serviceArea.radiusKm, 24.5);
    assert.deepEqual(partial.data.data.provider.serviceArea.governorates, ['QA Governorate']);

    const saved = await request(updatePath, {
      method: 'PATCH',
      token: adminToken,
      body: {
        updatedAt: partial.data.data.provider.updatedAt,
        fullName: 'QA Provider Updated',
        bio: 'QA persisted biography',
        yearsOfExperience: 7,
        education: [{ degree: 'QA Updated Degree', institution: 'QA Updated Institution', year: 2022 }],
        certifications: [{ name: 'QA Updated Certification', issuer: 'QA Updated Issuer', year: 2023 }],
        availability: { weeklySlots: [{ day: 1, from: '10:00', to: '18:00' }] },
      },
    });
    assert.equal(saved.status, 200, JSON.stringify(saved.data));
    assert.equal(saved.data.data.provider.fullName, 'QA Provider Updated');
    const latestUpdatedAt = saved.data.data.provider.updatedAt;

    const conflict = await request(updatePath, {
      method: 'PATCH',
      token: adminToken,
      body: { updatedAt: initialUpdatedAt, fullName: 'QA Stale Overwrite' },
    });
    assert.equal(conflict.status, 409);
    assert.equal(conflict.data.code, 'CHANGED_MEANWHILE');

    const independentRead = await request(detailPath, { token: adminToken });
    assert.equal(independentRead.status, 200);
    assert.equal(independentRead.data.data.provider.fullName, 'QA Provider Updated');
    assert.equal(independentRead.data.data.provider.updatedAt, latestUpdatedAt);

    const databaseProfile = await ProviderProfile.findById(providerId).lean();
    assert.equal(databaseProfile.fullName, 'QA Provider Updated');
    assert.equal(databaseProfile.bio, 'QA persisted biography');
    assert.equal(databaseProfile.yearsOfExperience, 7);
    assert.equal(databaseProfile.serviceArea.radiusKm, 24.5);
    assert.deepEqual(databaseProfile.serviceArea.governorates, ['QA Governorate']);
    assert.equal(databaseProfile.availability.weeklySlots[0].day, 1);

    const list = await request(
      `/provider-applications?status=submitted&professionId=${professionId}&page=1&limit=100`,
      { token: adminToken },
    );
    assert.equal(list.status, 200, JSON.stringify(list.data));
    const listItem = list.data.data.applications.find((item) => item.id === applicationId);
    assert.ok(listItem, 'QA application missing from filtered list');
    assert.equal(listItem.providerId.fullName, 'QA Provider Updated');

    const audit = await AuditLog.findOne({
      action: 'provider.updated',
      target: records.profile._id,
      targetModel: 'ProviderProfile',
    }).sort({ createdAt: -1 });
    assert.ok(audit, 'Provider update audit row was not created');
    assert.ok(audit.meta.fields.includes('fullName'));
    assert.equal(audit.meta.fullName, undefined);
    assert.equal(audit.meta.bio, undefined);

    const noProviderToken = await login(QA_NO_PROVIDER_EMAIL, QA_NO_PROVIDER_PASSWORD);
    const forbidden = await request(updatePath, {
      method: 'PATCH',
      token: noProviderToken,
      body: { updatedAt: latestUpdatedAt, fullName: 'QA Forbidden Update' },
    });
    assert.equal(forbidden.status, 403);
    const afterForbidden = await ProviderProfile.findById(providerId).lean();
    assert.equal(afterForbidden.fullName, 'QA Provider Updated');
    assert.equal(afterForbidden.updatedAt.toISOString(), latestUpdatedAt);

    const invalidId = await request('/provider-applications/not-an-id', { token: adminToken });
    assert.equal(invalidId.status, 400);
    const missingId = await request('/provider-applications/0123456789abcdef01234567', { token: adminToken });
    assert.equal(missingId.status, 404);

    console.log(JSON.stringify({
      verification: 'ok',
      database: mongoose.connection.name,
      applicationId,
      providerId,
      checks: {
        unauthenticated: 401,
        invalidPayloads: invalidPayloads.length,
        partialNestedUpdate: 'preserved sibling governorates',
        authorizedSave: 200,
        staleConflict: 409,
        independentRead: 'persisted',
        databaseRead: 'persisted',
        filteredList: 'updated name present',
        audit: 'field names only',
        unauthorized: 403,
        invalidId: 400,
        missingId: 404,
      },
    }, null, 2));
  });
}

async function cleanup() {
  await runWithDatabase('QA provider cleanup', async () => {
    const records = await findQaRecords();
    if (records.application) await ProviderApplication.deleteOne({ _id: records.application._id });
    if (records.profile) await ProviderProfile.deleteOne({ _id: records.profile._id });
    if (records.user) await User.deleteOne({ _id: records.user._id });

    const noProvider = await Staff.findOne({ email: QA_NO_PROVIDER_EMAIL });
    if (noProvider) {
      await Session.deleteMany({ staff: noProvider._id });
      await Staff.deleteOne({ _id: noProvider._id });
    }

    const remainingAudit = records.profile
      ? await AuditLog.countDocuments({ action: 'provider.updated', target: records.profile._id })
      : 0;
    console.log(JSON.stringify({
      cleanup: 'ok',
      removedQaDomainRecords: true,
      removedQaNoProviderStaff: true,
      retainedAppendOnlyAuditRows: remainingAudit,
    }, null, 2));
  });
}

const mode = process.argv[2];
const action = { setup, verify, cleanup }[mode];
if (!action) {
  console.error('Usage: node provider-profile-api-check.cjs setup | verify | cleanup');
  process.exitCode = 1;
} else {
  action().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
