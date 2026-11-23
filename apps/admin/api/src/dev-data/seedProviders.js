// Creates fake providers with submitted applications and documents, so the review screens have data to test.
// Run it yourself:  npm run seed:providers            (does nothing if the fake data already exists)
//                   npm run seed:providers -- --reset (deletes ONLY the fake data, then creates it again)

const path = require('path');
const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '..', '..', 'config.env'), quiet: true });
const User = require('../models/userModel');
const ProviderProfile = require('../models/providerProfileModel');
const ProviderApplication = require('../models/providerApplicationModel');
const ProviderDocument = require('../models/providerDocumentModel');
const Interview = require('../models/interviewModel');
const PracticalExam = require('../models/practicalExamModel');

// Every fake account uses this email pattern, so --reset never touches real data
const SEED_EMAIL = /^seed-provider-\d+@example\.com$/;
const DAY = 24 * 60 * 60 * 1000;

// The last one stays a draft: it must NOT appear in the admin panel
const PROVIDERS = [
  { fullName: 'Dr. Ahmed Samir', location: 'Cairo', years: 8, status: 'submitted', daysAgo: 3 },
  { fullName: 'Mona Adel', location: 'Giza', years: 4, status: 'submitted', daysAgo: 2 },
  { fullName: 'Youssef Hany', location: 'Alexandria', years: 12, status: 'submitted', daysAgo: 1 },
  { fullName: 'Nour Khaled', location: 'Mansoura', years: 2, status: 'draft', daysAgo: 0 },
];
const DOCUMENT_TYPES = ['national_id', 'professional_license', 'graduation_certificate'];

const deleteSeedData = async () => {
  const users = await User.distinct('_id', { email: SEED_EMAIL });
  const profiles = await ProviderProfile.distinct('_id', { userId: mongoose.trusted({ $in: users }) });
  const applications = await ProviderApplication.distinct('_id', {
    providerId: mongoose.trusted({ $in: profiles }),
  });
  const inApplications = { applicationId: mongoose.trusted({ $in: applications }) };

  await Promise.all([
    ProviderDocument.deleteMany(inApplications),
    Interview.deleteMany(inApplications),
    PracticalExam.deleteMany(inApplications),
  ]);
  await ProviderApplication.deleteMany({ _id: mongoose.trusted({ $in: applications }) });
  await ProviderProfile.deleteMany({ _id: mongoose.trusted({ $in: profiles }) });
  await User.deleteMany({ _id: mongoose.trusted({ $in: users }) });
  console.log(`Deleted ${users.length} fake providers and their data`);
};

const createSeedData = async () => {
  for (const [index, item] of PROVIDERS.entries()) {
    const number = index + 1;
    const user = await User.create({
      role: 'provider',
      email: `seed-provider-${number}@example.com`,
      phone: `+2010000000${number}`,
      emailVerified: true,
      phoneVerified: true,
    });
    const professionId = new mongoose.Types.ObjectId(); // fake: professions are not built yet
    const profile = await ProviderProfile.create({
      userId: user._id,
      fullName: item.fullName,
      bio: `${item.fullName} - test provider created by seedProviders.js`,
      location: item.location,
      professionId,
      yearsOfExperience: item.years,
      education: 'Faculty of Medicine',
      professionalLicense: `LIC-${1000 + number}`,
      serviceArea: item.location,
    });
    const application = await ProviderApplication.create({
      providerId: profile._id,
      professionId,
      professionalInformation: { yearsOfExperience: item.years, licenseNumber: `LIC-${1000 + number}` },
      status: item.status,
      submittedAt: item.status === 'draft' ? null : new Date(Date.now() - item.daysAgo * DAY),
    });
    await ProviderDocument.create(
      DOCUMENT_TYPES.map((type) => ({
        applicationId: application._id,
        providerId: profile._id,
        documentType: type,
        fileUrl: `https://example.com/files/seed-provider-${number}/${type}.pdf`,
        fileName: `${type}.pdf`,
      }))
    );
    console.log(`${item.status.padEnd(9)} application ${application._id}  (${item.fullName})`);
  }
};

const run = async () => {
  try {
    if (!process.env.MONGO_URI) throw new Error('Missing in config.env: MONGO_URI');
    await mongoose.connect(process.env.MONGO_URI);

    if (process.argv.includes('--reset')) await deleteSeedData();
    else if (await User.exists({ email: SEED_EMAIL })) {
      console.log('Fake providers already exist. Use: npm run seed:providers -- --reset');
      return;
    }

    await createSeedData();
    console.log('Done. Drafts are hidden from the admin panel on purpose.');
  } catch (err) {
    console.log('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

run();
