// The v3 provider workspace over HTTP (logged-in providers only): verification center, interview and exam actions,
// available services, service applications, online exams, matched patient requests, offers and direct requests.
// Every rule lives in the services; these handlers only read the request and shape the answer.
const ProviderProfile = require("../models/ProviderProfile");
const verification = require("../services/verification.service");
const applications = require("../services/serviceApplication.service");
const marketplace = require("../services/marketplace.service");
const { handle, httpError } = require("../utils/httpError");

const ok = (res, data, status = 200, extra = {}) => res.status(status).json({ success: true, ...extra, data });

// ---------- verification center ----------
const getVerification = handle(async (req, res) => ok(res, { verification: await verification.getVerification(req.user) }));

// PATCH /availability   { isAvailable }  the "accepting new requests" switch
const setAvailability = handle(async (req, res) => {
  if (typeof req.body?.isAvailable !== "boolean") throw httpError(400, "isAvailable must be true or false.", "VALIDATION_ERROR");
  const profile = await ProviderProfile.findOneAndUpdate(
    { userId: req.user._id },
    { $set: { isAvailable: req.body.isAvailable } },
    { returnDocument: "after" }
  ).select("isAvailable");
  if (!profile) throw httpError(404, "Complete your provider profile first.", "PROFILE_MISSING");
  ok(res, { isAvailable: profile.isAvailable !== false });
});

const confirmInterview = handle(async (req, res) => ok(res, { interview: await applications.confirmInterview(req.user, req.params.id) }));
const rescheduleInterview = handle(async (req, res) =>
  ok(res, { interview: await applications.requestInterviewReschedule(req.user, req.params.id, req.body) })
);

// ---------- services and applications ----------
const availableServices = handle(async (req, res) => ok(res, await applications.listAvailableServices(req.user, req.query)));
const availableService = handle(async (req, res) => ok(res, { service: await applications.getAvailableService(req.user, req.params.catalogId) }));
const uploadServiceDocument = handle(async (req, res) =>
  ok(
    res,
    {
      service: await applications.uploadServiceDocument(req.user, req.params.catalogId, req.params.requirementKey, req.file, {
        expiresAt: req.body?.expiresAt || null
      })
    },
    201
  )
);
const approvedServices = handle(async (req, res) => ok(res, { services: await applications.listApprovedServices(req.user) }));
const apply = handle(async (req, res) => ok(res, { application: await applications.apply(req.user, req.body || {}) }, 201));
const myApplications = handle(async (req, res) => ok(res, { applications: await applications.listMyApplications(req.user, req.query) }));
const myApplication = handle(async (req, res) => ok(res, { application: await applications.getMyApplication(req.user, req.params.id) }));
const replaceApplicationDocument = handle(async (req, res) =>
  ok(
    res,
    {
      application: await applications.replaceApplicationDocument(req.user, req.params.id, req.params.requirementKey, req.file, {
        expiresAt: req.body?.expiresAt || null
      })
    },
    201
  )
);
const infoResponse = handle(async (req, res) =>
  ok(res, { application: await applications.respondToInfoRequest(req.user, req.params.id, req.body || {}) })
);
const confirmPractical = handle(async (req, res) => ok(res, { exam: await applications.confirmPracticalExam(req.user, req.params.id) }));
const reschedulePractical = handle(async (req, res) =>
  ok(res, { exam: await applications.requestPracticalReschedule(req.user, req.params.id, req.body) })
);
const myPracticalAssessments = handle(async (req, res) =>
  ok(res, { assessments: await applications.listMyPracticalAssessments(req.user) })
);

// ---------- online exams removed ----------
const onlineExamRemoved = () =>
  handle(async () => {
    throw httpError(
      410,
      "Online exams for service applications have been removed. View scheduled practical assessments at /api/provider/practical-exams.",
      "WORKFLOW_REMOVED"
    );
  });
const onlineExams = onlineExamRemoved();
const onlineExam = onlineExamRemoved();
const startExam = onlineExamRemoved();
const attempt = onlineExamRemoved();
const saveAnswers = onlineExamRemoved();
const submitExam = onlineExamRemoved();

// ---------- patient requests, offers, direct requests ----------
const requests = handle(async (req, res) => {
  const { eligibility, items, total, page, limit } = await marketplace.listMatchingRequests(req.user, req.query);
  ok(res, { eligibility, requests: items }, 200, { total, page, limit });
});
const request = handle(async (req, res) => ok(res, { request: await marketplace.getMatchingRequest(req.user, req.params.id) }));
const sendOffer = handle(async (req, res) => ok(res, { request: await marketplace.sendOffer(req.user, req.params.id, req.body || {}) }, 201));
const offers = handle(async (req, res) => ok(res, { offers: await marketplace.listMyOffers(req.user, req.query) }));
const withdrawOffer = handle(async (req, res) => ok(res, { offer: await marketplace.withdrawOffer(req.user, req.params.id) }));
const directRequests = handle(async (req, res) => ok(res, { requests: await marketplace.listDirectRequests(req.user, req.query) }));
const acceptDirect = handle(async (req, res) => ok(res, await marketplace.acceptDirect(req.user, req.params.id), 201));
const declineDirect = handle(async (req, res) => ok(res, { request: await marketplace.declineDirect(req.user, req.params.id, req.body || {}) }));
const counterDirect = handle(async (req, res) => ok(res, { request: await marketplace.counterDirect(req.user, req.params.id, req.body || {}) }));

// ---------- the v2 workflow that v3 removed ----------
const gone = (message) =>
  handle(async () => {
    throw httpError(410, message, "WORKFLOW_REMOVED");
  });

module.exports = {
  getVerification,
  setAvailability,
  confirmInterview,
  rescheduleInterview,
  availableServices,
  availableService,
  uploadServiceDocument,
  approvedServices,
  apply,
  myApplications,
  myApplication,
  replaceApplicationDocument,
  infoResponse,
  confirmPractical,
  reschedulePractical,
  myPracticalAssessments,
  onlineExams,
  onlineExam,
  startExam,
  attempt,
  saveAnswers,
  submitExam,
  requests,
  request,
  sendOffer,
  offers,
  withdrawOffer,
  directRequests,
  acceptDirect,
  declineDirect,
  counterDirect,
  gone
};
