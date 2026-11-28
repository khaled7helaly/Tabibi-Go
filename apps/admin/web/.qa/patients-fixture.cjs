const mongoose = require('../../api/node_modules/mongoose');
const { loadEnv } = require('../../api/src/config/env');
const { runWithDatabase } = require('../../api/src/config/database');
const { DAY } = require('../../api/src/utils/time');
const User = require('../../api/src/models/userModel');
const PatientProfile = require('../../api/src/models/patientProfileModel');
const PatientVerification = require('../../api/src/models/patientVerificationModel');
const Notification = require('../../api/src/models/notificationModel');
const Staff = require('../../api/src/models/staffModel');

loadEnv();

const QA_EMAIL = /^qa-patient-\d+@tabibigo\.test$/;
const governorates = ['Cairo', 'Giza', 'Alexandria'];
const areas = ['Nasr City', 'Dokki', 'Smouha'];

const removeQaData = async () => {
  const users = await User.distinct('_id', { email: QA_EMAIL });
  const profiles = await PatientProfile.distinct('_id', { userId: mongoose.trusted({ $in: users }) });
  await PatientVerification.deleteMany({ patientId: mongoose.trusted({ $in: profiles }) });
  await Notification.deleteMany({ userId: mongoose.trusted({ $in: users }) });
  await PatientProfile.deleteMany({ _id: mongoose.trusted({ $in: profiles }) });
  await User.deleteMany({ _id: mongoose.trusted({ $in: users }) });
  console.log(`Removed ${users.length} QA patient accounts`);
};

const createQaData = async () => {
  const staff = await Staff.findOne({ email: 'qa-admin@tabibigo.test' }).select('_id').lean();
  const createdAt = (daysAgo) => new Date(Date.now() - daysAgo * DAY);

  for (let index = 1; index <= 24; index += 1) {
    const suffix = String(index).padStart(2, '0');
    const governorate = governorates[(index - 1) % governorates.length];
    const area = areas[(index - 1) % areas.length];
    const status = index <= 12 ? 'pending' : index <= 17 ? 'verified' : index <= 20 ? 'rejected' : 'none';
    const user = await User.create({
      role: 'patient',
      phone: `+2010${String(index).padStart(8, '0')}`,
      email: `qa-patient-${suffix}@tabibigo.test`,
      phoneVerified: true,
      isActive: index !== 24,
      createdAt: createdAt(index + 1),
    });
    const profile = await PatientProfile.create({
      userId: user._id,
      fullName: `QA-Patient ${suffix} ${governorate}`,
      dateOfBirth: new Date(Date.UTC(1985 + (index % 15), index % 12, 10)),
      gender: index % 2 === 0 ? 'male' : 'female',
      location: { governorate, area, address: `${suffix} QA Test Street` },
      identityStatus: status,
      createdAt: createdAt(index),
    });

    if (index === 1) {
      await PatientVerification.create({
        patientId: profile._id,
        idDocumentUrl: 'https://example.com/qa-patient-01/old-id.jpg',
        selfieUrl: 'https://example.com/qa-patient-01/old-selfie.jpg',
        status: 'rejected',
        rejectionReason: 'QA fixture: the previous ID image was not clear.',
        reviewedAt: createdAt(3),
        reviewedBy: staff?._id,
        createdAt: createdAt(3),
      });
    }

    if (status !== 'none') {
      await PatientVerification.create({
        patientId: profile._id,
        idDocumentUrl: `https://example.com/qa-patient-${suffix}/id.jpg`,
        selfieUrl: `https://example.com/qa-patient-${suffix}/selfie.jpg`,
        status,
        rejectionReason: status === 'rejected' ? 'QA fixture: the selfie does not show the full face.' : undefined,
        reviewedAt: status === 'pending' ? undefined : createdAt(1),
        reviewedBy: status === 'pending' ? undefined : staff?._id,
        createdAt: createdAt(index),
      });
    }
  }

  const summary = await PatientProfile.aggregate([{ $group: { _id: '$identityStatus', count: { $sum: 1 } } }]);
  console.log('Created 24 QA patients:', summary.map((item) => `${item._id}=${item.count}`).join(', '));
};

runWithDatabase(
  'QA Patients Fixture',
  async () => {
    if (process.argv.includes('--reset')) await removeQaData();
    if (await User.exists({ email: QA_EMAIL })) {
      console.log('QA patients already exist. Use --reset to recreate them.');
      return;
    }
    await createQaData();
  },
  { devOnly: true },
);
