// The review state of a provider application, COMPUTED from its documents and interviews, never stored (Step 10):
//   requiredDocuments  one line per document type the profession requires, with its state
//   verification       the four stages: identity, license, experience, skills (verified, pending or rejected)
//   blockers           every reason the application cannot be approved yet (empty = it can be)
// Limit: checking documents with the issuing bodies (Ministry of Health, syndicates) and calling previous workplaces
// is done BY HAND by the admin. The system only records each document decision, and the call result goes in the
// interview notes (staff only: never sent to the provider, never written to the audit log).

const mongoose = require('mongoose');
const Profession = require('../models/professionModel');
const ProviderDocument = require('../models/providerDocumentModel');
const Interview = require('../models/interviewModel');
const PracticalExam = require('../models/practicalExamModel');
const ProviderServiceAccess = require('../models/providerServiceAccessModel');
const { documentLabel } = require('../constants');

// Each stage and the document types it looks at (only the ones the profession requires count)
const STAGES = {
  identity: ['national_id'],
  license: ['degree', 'internship', 'license', 'syndicate_card'],
  experience: ['experience'],
  skills: ['bls'],
};

const isOpen = (item) => item.status === 'scheduled' || (item.status === 'completed' && item.result === 'pending');

// approved: one is approved; pending: none approved and one pending; rejected: all rejected; missing: none
const stateOf = (documents, type) => {
  const ofType = documents.filter((doc) => doc.documentType === type);
  if (ofType.some((doc) => doc.status === 'approved')) return 'approved';
  if (ofType.some((doc) => doc.status === 'pending')) return 'pending';
  return ofType.length ? 'rejected' : 'missing';
};

// profession: { requiredDocumentTypes } or null; documents, interviews, exams: of this application only
// (exams = the application's own exams, without serviceAccessId); hasApprovedService: Boolean
exports.reviewOf = ({ profession, documents, interviews, exams, hasApprovedService }) => {
  const required = profession ? profession.requiredDocumentTypes : [];

  const requiredDocuments = required.map((type) => ({
    documentType: type,
    label: documentLabel(type),
    state: stateOf(documents, type),
  }));

  const interviewPassed = interviews.some((item) => item.status === 'completed' && item.result === 'passed');
  const extra = { identity: true, license: true, experience: interviewPassed, skills: hasApprovedService };
  const verification = {};
  for (const [stage, types] of Object.entries(STAGES)) {
    const relevant = types.filter((type) => required.includes(type));
    const states = relevant.map((type) => stateOf(documents, type));
    if (states.every((state) => state === 'approved') && extra[stage]) verification[stage] = 'verified';
    else if (states.includes('rejected')) verification[stage] = 'rejected';
    else verification[stage] = 'pending';
  }

  const blockers = [];
  // Decision of this editor: without a known profession nothing tells which documents are needed
  if (!profession) blockers.push('profession_missing');
  requiredDocuments
    .filter((item) => item.state === 'missing' || item.state === 'rejected')
    .forEach((item) => blockers.push(`document_missing:${item.documentType}`));
  // Any pending document must be decided, required or not (a rejected one with an approved replacement is fine)
  [...new Set(documents.filter((doc) => doc.status === 'pending').map((doc) => doc.documentType))].forEach((type) =>
    blockers.push(`document_pending:${type}`)
  );
  if (!interviewPassed) blockers.push('interview_not_passed');
  if ([...interviews, ...exams].some(isOpen)) blockers.push('assessment_open');

  return { requiredDocuments, verification, blockers };
};

// Which of these providers have at least one approved service access (the skills stage): one query for all of them.
// Returns a Set of provider ids (strings).
exports.providersWithApprovedService = async (providerIds) => {
  const ids = await ProviderServiceAccess.distinct('providerId', {
    providerId: mongoose.trusted({ $in: providerIds.filter(Boolean) }),
    status: 'approved',
  });
  return new Set(ids.map(String));
};

// Loads everything reviewOf needs for MANY applications at once: one query per collection, never one per row.
// Returns { reviews: Map(application id -> { requiredDocuments, verification, blockers }), professions: Map(id -> profession) }
exports.reviewsFor = async (applications) => {
  const appIds = applications.map((app) => app._id);
  const providerIds = applications.map((app) => app.providerId?._id || app.providerId);
  const professionIds = [...new Set(applications.map((app) => app.professionId).filter(Boolean).map(String))];
  const inApps = { applicationId: mongoose.trusted({ $in: appIds }) };

  const [professions, documents, interviews, exams, withService] = await Promise.all([
    Profession.find({ _id: mongoose.trusted({ $in: professionIds }) }).lean(),
    ProviderDocument.find(inApps).select('applicationId documentType status').lean(),
    Interview.find(inApps).select('applicationId status result').lean(),
    // only the application's own exams count, not the exam of a service (filter null matches a missing field too)
    PracticalExam.find({ ...inApps, serviceAccessId: null }).select('applicationId status result').lean(),
    exports.providersWithApprovedService(providerIds),
  ]);

  const byId = new Map(professions.map((p) => [String(p._id), p]));
  const of = (list, appId) => list.filter((item) => String(item.applicationId) === String(appId));
  const reviews = new Map();
  for (const app of applications) {
    reviews.set(
      String(app._id),
      exports.reviewOf({
        profession: byId.get(String(app.professionId)) || null,
        documents: of(documents, app._id),
        interviews: of(interviews, app._id),
        exams: of(exams, app._id),
        hasApprovedService: withService.has(String(app.providerId?._id || app.providerId)),
      })
    );
  }
  return { reviews, professions: byId };
};
