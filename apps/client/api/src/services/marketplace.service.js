// Marketplace: Provider feed (available requests) and application submission. Providers see open requests they're
// eligible for, apply with their proposed time and price, and patients compare the offers to select one.
const mongoose = require("mongoose");
const { PatientRequest } = require("../models/PatientRequest");
const { Offer, OFFER_STATUSES } = require("../models/Offer");
const { Booking } = require("../models/Booking");
const ServiceCatalog = require("../models/ServiceCatalog");
const ProviderProfile = require("../models/ProviderProfile");
const PatientProfile = require("../models/PatientProfile");
const { ServiceAccess } = require("../models/ServiceAccess");
const { sendNotification } = require("./notification.service");
const { ensureConversation } = require("./chat.service");
const domainEvents = require("./domainEvents.service");
const { httpError, isObjectId } = require("../utils/httpError");

/**
 * Check if provider is eligible for a service (approved, authorized for service, not revoked)
 */
const checkProviderEligibility = async (providerUserId, catalogId) => {
  const provider = await ProviderProfile.findOne({ userId: providerUserId }).lean();
  
  if (!provider) {
    throw httpError(400, "Provider profile not found.", "PROFILE_NOT_FOUND");
  }

  if (!provider.isApproved) {
    throw httpError(403, "Your provider account is not approved yet.", "PROVIDER_NOT_APPROVED");
  }

  // Check if provider has access to this service (approved service access)
  const serviceAccess = await ServiceAccess.findOne({
    providerId: provider._id,
    catalogId,
    status: "approved"
  }).lean();

  if (!serviceAccess) {
    throw httpError(403, "You are not authorized to offer this service.", "SERVICE_NOT_AUTHORIZED");
  }

  return { provider, serviceAccess };
};

/**
 * Get available requests feed (Provider view)
 * Shows open requests for services the provider is authorized for, in their coverage area
 */
const getAvailableRequests = async (providerUserId, query = {}) => {
  const { catalogId, governorate, page = 1, limit = 20 } = query;

  // Get provider profile and their authorized services
  const provider = await ProviderProfile.findOne({ userId: providerUserId }).lean();
  if (!provider || !provider.isApproved) {
    return { requests: [], pagination: { total: 0, page: 1, limit: 20, pages: 0 } };
  }

  // Get provider's authorized catalog services
  const authorizedServices = await ServiceAccess.find({
    providerId: provider._id,
    status: "approved"
  }).select("catalogId").lean();

  const authorizedCatalogIds = authorizedServices.map((s) => s.catalogId);
  if (authorizedCatalogIds.length === 0) {
    return { requests: [], pagination: { total: 0, page: 1, limit: 20, pages: 0 } };
  }

  // Build filter: open requests, for authorized services, not expired
  const filter = {
    status: "open",
    catalogId: { $in: authorizedCatalogIds },
    expiresAt: { $gt: new Date() }
  };

  // Filter by specific catalog if provided
  if (catalogId && isObjectId(catalogId)) {
    filter.catalogId = catalogId;
  }

  // Filter by governorate if provided (provider coverage)
  if (governorate && typeof governorate === "string") {
    filter["address.governorate"] = governorate.trim();
  }

  // Exclude requests where this provider already applied
  const existingOffers = await Offer.find({
    providerUserId,
    requestId: { $exists: true }
  }).select("requestId").lean();
  
  const appliedRequestIds = existingOffers.map((o) => o.requestId);
  if (appliedRequestIds.length > 0) {
    filter._id = { $nin: appliedRequestIds };
  }

  const skip = (Math.max(1, parseInt(page, 10)) - 1) * Math.min(parseInt(limit, 10), 100);
  const actualLimit = Math.min(parseInt(limit, 10), 100);

  const [requests, total] = await Promise.all([
    PatientRequest.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(actualLimit)
      .lean(),
    PatientRequest.countDocuments(filter)
  ]);

  // Enrich with service info (but NOT full patient details - privacy)
  const catalogIds = [...new Set(requests.map((r) => r.catalogId).filter(Boolean))];
  const catalogs = await ServiceCatalog.find({ _id: { $in: catalogIds } })
    .select("code nameAr nameEn imageUrl pricing")
    .lean();
  const catalogMap = new Map(catalogs.map((c) => [String(c._id), c]));

  return {
    requests: requests.map((request) => {
      const catalog = catalogMap.get(String(request.catalogId));
      return {
        id: request._id,
        type: request.type || "public",
        description: request.description,
        // Show coarse location only (not full address until selected)
        governorate: request.address?.governorate || null,
        city: request.address?.city || null,
        preferredTime: request.preferredTime,
        budget: request.budget || null,
        minPriceSnapshot: request.minPriceSnapshot || null,
        currency: request.currency || "EGP",
        offersCount: request.offersCount || 0,
        expiresAt: request.expiresAt,
        createdAt: request.createdAt,
        service: catalog
          ? {
              id: catalog._id,
              code: catalog.code,
              nameAr: catalog.nameAr,
              nameEn: catalog.nameEn,
              imageUrl: catalog.imageUrl || null,
              minPrice: ServiceCatalog.minPriceOf(catalog)
            }
          : null
      };
    }),
    pagination: {
      total,
      page: parseInt(page, 10),
      limit: actualLimit,
      pages: Math.ceil(total / actualLimit)
    }
  };
};

/**
 * Get request detail for provider (before applying)
 * Shows more details than the feed, but still not full patient info (privacy)
 */
const getRequestDetailForProvider = async (requestId, providerUserId) => {
  if (!isObjectId(requestId)) {
    throw httpError(404, "Request not found.", "NOT_FOUND");
  }

  const request = await PatientRequest.findOne({
    _id: requestId,
    status: "open",
    expiresAt: { $gt: new Date() }
  }).lean();

  if (!request) {
    throw httpError(404, "Request not found or no longer available.", "NOT_FOUND");
  }

  // Check if provider already applied
  const existingOffer = await Offer.findOne({
    requestId: request._id,
    providerUserId
  }).lean();

  // Load service catalog
  const catalog = await ServiceCatalog.findById(request.catalogId)
    .select("code nameAr nameEn shortDescriptionAr shortDescriptionEn imageUrl pricing")
    .lean();

  return {
    request: {
      id: request._id,
      type: request.type || "public",
      description: request.description,
      governorate: request.address?.governorate || null,
      city: request.address?.city || null,
      preferredTime: request.preferredTime,
      budget: request.budget || null,
      minPriceSnapshot: request.minPriceSnapshot || null,
      currency: request.currency || "EGP",
      notes: request.notes || null,
      offersCount: request.offersCount || 0,
      expiresAt: request.expiresAt,
      createdAt: request.createdAt
    },
    service: catalog
      ? {
          id: catalog._id,
          code: catalog.code,
          nameAr: catalog.nameAr,
          nameEn: catalog.nameEn,
          shortDescriptionAr: catalog.shortDescriptionAr,
          shortDescriptionEn: catalog.shortDescriptionEn,
          imageUrl: catalog.imageUrl || null,
          minPrice: ServiceCatalog.minPriceOf(catalog),
          estimatedDuration: ServiceCatalog.durationOf(catalog)
        }
      : null,
    alreadyApplied: !!existingOffer,
    existingOffer: existingOffer
      ? {
          id: existingOffer._id,
          price: existingOffer.price,
          availableAt: existingOffer.availableAt,
          durationMinutes: existingOffer.durationMinutes,
          message: existingOffer.message || null,
          status: existingOffer.status,
          createdAt: existingOffer.createdAt
        }
      : null
  };
};

/**
 * Apply to a request (Provider submits an offer)
 * Creates an Offer, increments offersCount, notifies patient
 */
const applyToRequest = async (requestId, providerUserId, offerData) => {
  if (!isObjectId(requestId)) {
    throw httpError(404, "Request not found.", "NOT_FOUND");
  }

  const { price, availableAt, durationMinutes, message } = offerData;

  // Validate offer data
  if (typeof price !== "number" || price <= 0) {
    throw httpError(400, "Price must be a positive number.", "INVALID_PRICE");
  }

  if (!availableAt) {
    throw httpError(400, "Available time is required.", "INVALID_TIME");
  }

  const proposedTime = new Date(availableAt);
  if (isNaN(proposedTime.getTime())) {
    throw httpError(400, "Invalid available time format.", "INVALID_TIME_FORMAT");
  }

  const now = new Date();
  const minLeadTime = new Date(now.getTime() + 2 * 60 * 60 * 1000);
  if (proposedTime < minLeadTime) {
    throw httpError(400, "Available time must be at least 2 hours from now.", "TIME_TOO_SOON");
  }

  if (!durationMinutes || durationMinutes < 15) {
    throw httpError(400, "Duration must be at least 15 minutes.", "INVALID_DURATION");
  }

  // Load request
  const request = await PatientRequest.findById(requestId);
  if (!request) {
    throw httpError(404, "Request not found.", "NOT_FOUND");
  }

  if (request.status !== "open") {
    throw httpError(400, `Cannot apply to a request with status '${request.status}'.`, "REQUEST_NOT_OPEN");
  }

  if (request.expiresAt < now) {
    throw httpError(400, "This request has expired.", "REQUEST_EXPIRED");
  }

  // Check provider eligibility
  const { provider } = await checkProviderEligibility(providerUserId, request.catalogId);

  // Check for duplicate application (unique index enforces this, but check early for better error)
  const existingOffer = await Offer.findOne({
    requestId: request._id,
    providerId: provider._id
  });

  if (existingOffer) {
    throw httpError(409, "You have already applied to this request.", "APPLICATION_ALREADY_EXISTS");
  }

  // Check if proposed time is within patient's preferred window (if specified)
  if (request.preferredTime?.to) {
    const preferredTo = new Date(request.preferredTime.to);
    if (proposedTime > preferredTo) {
      throw httpError(400, "Proposed time is outside the patient's preferred time range.", "TIME_OUTSIDE_RANGE");
    }
  }

  // Create the offer
  const offer = await Offer.create({
    requestId: request._id,
    providerId: provider._id,
    providerUserId,
    kind: "offer",
    price,
    message: message?.trim() || null,
    availableAt: proposedTime,
    durationMinutes: parseInt(durationMinutes, 10),
    status: "sent"
  });

  // Increment offers count
  await PatientRequest.updateOne(
    { _id: request._id },
    { $inc: { offersCount: 1 } }
  );

  // Notify patient (best-effort, non-blocking)
  sendNotification({
    userId: request.patientUserId,
    role: "patient",
    type: "offer_received",
    title: "عرض جديد",
    titleEn: "New Offer",
    body: `تلقيت عرضًا جديدًا لطلب الخدمة.`,
    bodyEn: `You received a new offer for your service request.`,
    referenceType: "patient_request",
    referenceId: request._id
  }).catch(() => {});

  // Notify provider (confirmation)
  sendNotification({
    userId: providerUserId,
    role: "provider",
    type: "application_submitted",
    title: "Application Submitted",
    titleEn: "Application Submitted",
    body: "تم إرسال عرضك بنجاح.",
    bodyEn: "Your offer has been submitted successfully.",
    referenceType: "patient_request",
    referenceId: request._id
  }).catch(() => {});

  return {
    offer,
    request: {
      id: request._id,
      offersCount: request.offersCount + 1
    }
  };
};

/**
 * List provider's own applications (offers they sent)
 */
const getMyApplications = async (providerUserId, query = {}) => {
  const { status, page = 1, limit = 20 } = query;

  const filter = { providerUserId };
  if (status && OFFER_STATUSES.includes(status)) {
    filter.status = status;
  }

  const skip = (Math.max(1, parseInt(page, 10)) - 1) * Math.min(parseInt(limit, 10), 100);
  const actualLimit = Math.min(parseInt(limit, 10), 100);

  const [offers, total] = await Promise.all([
    Offer.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(actualLimit)
      .lean(),
    Offer.countDocuments(filter)
  ]);

  // Enrich with request and service info
  const requestIds = [...new Set(offers.map((o) => o.requestId).filter(Boolean))];
  const requests = await PatientRequest.find({ _id: { $in: requestIds } })
    .select("catalogId address preferredTime status createdAt")
    .lean();
  const requestMap = new Map(requests.map((r) => [String(r._id), r]));

  const catalogIds = [...new Set(requests.map((r) => r.catalogId).filter(Boolean))];
  const catalogs = await ServiceCatalog.find({ _id: { $in: catalogIds } })
    .select("code nameAr nameEn imageUrl")
    .lean();
  const catalogMap = new Map(catalogs.map((c) => [String(c._id), c]));

  return {
    applications: offers.map((offer) => {
      const request = requestMap.get(String(offer.requestId));
      const catalog = request ? catalogMap.get(String(request.catalogId)) : null;
      
      return {
        id: offer._id,
        status: offer.status,
        price: offer.price,
        availableAt: offer.availableAt,
        durationMinutes: offer.durationMinutes,
        message: offer.message || null,
        createdAt: offer.createdAt,
        acceptedAt: offer.acceptedAt || null,
        closedAt: offer.closedAt || null,
        request: request
          ? {
              id: request._id,
              status: request.status,
              governorate: request.address?.governorate || null,
              city: request.address?.city || null,
              createdAt: request.createdAt
            }
          : null,
        service: catalog
          ? {
              id: catalog._id,
              code: catalog.code,
              nameAr: catalog.nameAr,
              nameEn: catalog.nameEn,
              imageUrl: catalog.imageUrl || null
            }
          : null
      };
    }),
    pagination: {
      total,
      page: parseInt(page, 10),
      limit: actualLimit,
      pages: Math.ceil(total / actualLimit)
    }
  };
};

/**
 * Get offers for a request (Patient view - full provider profiles for comparison)
 * No N+1 queries, privacy enforced (no phone/email/documents)
 */
const getRequestOffers = async (requestId, patientUserId) => {
  if (!isObjectId(requestId)) {
    throw httpError(404, "Request not found.", "NOT_FOUND");
  }

  // Verify ownership
  const request = await PatientRequest.findOne({
    _id: requestId,
    patientUserId
  }).lean();

  if (!request) {
    throw httpError(404, "Request not found.", "NOT_FOUND");
  }

  // Load all offers for this request
  const offers = await Offer.find({ requestId: request._id })
    .sort({ createdAt: 1 }) // Oldest first
    .lean();

  if (offers.length === 0) {
    return { offers: [], request: { id: request._id, status: request.status } };
  }

  // Load provider profiles (one query, no N+1)
  const providerIds = [...new Set(offers.map((o) => o.providerId))];
  const providers = await ProviderProfile.find({ _id: { $in: providerIds } })
    .select("fullName photoUrl yearsOfExperience ratingAvg ratingCount professionId")
    .lean();
  const providerMap = new Map(providers.map((p) => [String(p._id), p]));

  return {
    offers: offers.map((offer) => {
      const provider = providerMap.get(String(offer.providerId));
      
      return {
        id: offer._id,
        status: offer.status,
        price: offer.price,
        availableAt: offer.availableAt,
        durationMinutes: offer.durationMinutes,
        message: offer.message || null,
        createdAt: offer.createdAt,
        provider: provider
          ? {
              id: provider._id,
              fullName: provider.fullName || "Provider",
              photoUrl: provider.photoUrl || null,
              yearsOfExperience: provider.yearsOfExperience || null,
              ratingAvg: provider.ratingAvg || null,
              ratingCount: provider.ratingCount || 0
              // NO phone, NO email, NO documents (privacy)
            }
          : null
      };
    }),
    request: {
      id: request._id,
      status: request.status,
      offersCount: request.offersCount || 0
    }
  };
};

/**
 * Select an offer (Patient accepts one provider's offer) - ATOMIC TRANSACTION
 * This is THE CORE of the booking system: creates exactly one booking per request
 * 
 * Transaction steps:
 * 1. PatientRequest: open → assigned (conditional on current status)
 * 2. Selected Offer: sent → accepted (conditional)
 * 3. All other Offers: sent → closed (batch update)
 * 4. Create Booking (source: "request", copy schedule from offer, snapshot tracking flag)
 * 5. Create/activate Conversation (idempotent via unique index)
 * 
 * Post-commit (best-effort):
 * - Notify selected provider (application accepted + booking confirmed)
 * - Notify rejected providers (request assigned to another provider)
 * - Notify patient (booking confirmed)
 */
const selectOffer = async (requestId, offerId, patientUserId) => {
  if (!isObjectId(requestId) || !isObjectId(offerId)) {
    throw httpError(400, "Invalid request or offer ID.", "INVALID_ID");
  }

  const session = await mongoose.startSession();
  
  try {
    await session.startTransaction();

    // 1. Load and lock request (verify ownership and status)
    const request = await PatientRequest.findOne({
      _id: requestId,
      patientUserId
    }).session(session);

    if (!request) {
      throw httpError(404, "Request not found.", "NOT_FOUND");
    }

    if (request.status !== "open") {
      throw httpError(409, `Cannot select an offer for a request with status '${request.status}'.`, "REQUEST_NOT_OPEN");
    }

    // 2. Load and verify the selected offer
    const selectedOffer = await Offer.findOne({
      _id: offerId,
      requestId: request._id
    }).session(session);

    if (!selectedOffer) {
      throw httpError(404, "Offer not found.", "OFFER_NOT_FOUND");
    }

    if (selectedOffer.status !== "sent") {
      throw httpError(400, `Cannot accept an offer with status '${selectedOffer.status}'.`, "INVALID_OFFER_STATUS");
    }

    // 3. Update request: open → assigned (conditional update)
    const requestUpdateResult = await PatientRequest.updateOne(
      { _id: request._id, status: "open" },
      {
        $set: {
          status: "assigned",
          assignedOfferId: selectedOffer._id,
          assignedAt: new Date()
        }
      }
    ).session(session);

    if (requestUpdateResult.modifiedCount === 0) {
      throw httpError(409, "Request status changed. Please refresh and try again.", "CONCURRENT_MODIFICATION");
    }

    // 4. Update selected offer: sent → accepted (conditional)
    const offerUpdateResult = await Offer.updateOne(
      { _id: selectedOffer._id, status: "sent" },
      {
        $set: {
          status: "accepted",
          acceptedAt: new Date()
        }
      }
    ).session(session);

    if (offerUpdateResult.modifiedCount === 0) {
      throw httpError(409, "Offer status changed. Please refresh and try again.", "CONCURRENT_MODIFICATION");
    }

    // 5. Close all other offers: sent → closed
    await Offer.updateMany(
      {
        requestId: request._id,
        _id: { $ne: selectedOffer._id },
        status: "sent"
      },
      {
        $set: {
          status: "closed",
          closedAt: new Date()
        }
      }
    ).session(session);

    // 6. Load provider and patient profiles
    const [provider, patient, catalog] = await Promise.all([
      ProviderProfile.findById(selectedOffer.providerId).session(session),
      PatientProfile.findOne({ userId: patientUserId }).session(session),
      ServiceCatalog.findById(request.catalogId).session(session)
    ]);

    if (!provider || !patient || !catalog) {
      throw httpError(500, "Failed to load required data for booking creation.", "DATA_LOAD_FAILED");
    }

    // 7. Create the Booking
    const booking = await Booking.create([{
      patientId: patient._id,
      patientUserId,
      providerId: provider._id,
      providerUserId: provider.userId,
      serviceId: null, // No service card, came from request
      catalogId: request.catalogId,
      requestId: request._id,
      offerId: selectedOffer._id,
      scheduledAt: new Date(selectedOffer.availableAt),
      durationMinutes: selectedOffer.durationMinutes,
      address: request.address,
      patientNotes: request.notes || null,
      priceSnapshot: selectedOffer.price,
      currencySnapshot: request.currency || "EGP",
      // Shared-contract mirrors for Admin API
      price: selectedOffer.price,
      source: "request",
      deliveryMode: "home_visit",
      paymentMethod: "cash",
      paymentStatus: "unpaid",
      status: "confirmed",
      bookingType: "from_offer"
    }], { session });

    const createdBooking = booking[0];

    // 8. Update request with booking ID
    await PatientRequest.updateOne(
      { _id: request._id },
      { $set: { assignedBookingId: createdBooking._id } }
    ).session(session);

    // 9. Create conversation (idempotent - unique index on bookingId handles races)
    // We'll do this post-commit to avoid transaction issues with the unique index race
    
    await session.commitTransaction();

    // 10. Post-commit: Ensure conversation (idempotent)
    try {
      await ensureConversation(createdBooking);
    } catch (convError) {
      console.error("Failed to create conversation:", convError.message);
      // Don't fail the booking if conversation creation fails
    }

    // 11. Post-commit: Send notifications (best-effort, non-blocking)
    // Notify selected provider
    sendNotification({
      userId: provider.userId,
      role: "provider",
      type: "booking_confirmed",
      title: "تم تأكيد الحجز",
      titleEn: "Booking Confirmed",
      body: "تم قبول عرضك! تم تأكيد الحجز.",
      bodyEn: "Your offer was accepted! Booking confirmed.",
      referenceType: "booking",
      referenceId: createdBooking._id
    }).catch(() => {});

    // Notify patient
    sendNotification({
      userId: patientUserId,
      role: "patient",
      type: "booking_confirmed",
      title: "تم تأكيد الحجز",
      titleEn: "Booking Confirmed",
      body: "تم تأكيد حجزك بنجاح!",
      bodyEn: "Your booking has been confirmed!",
      referenceType: "booking",
      referenceId: createdBooking._id
    }).catch(() => {});

    // Notify rejected providers
    const rejectedOffers = await Offer.find({
      requestId: request._id,
      _id: { $ne: selectedOffer._id },
      status: "closed"
    }).select("providerUserId").lean();

    for (const rejectedOffer of rejectedOffers) {
      sendNotification({
        userId: rejectedOffer.providerUserId,
        role: "provider",
        type: "offer_closed",
        title: "Request Assigned",
        titleEn: "Request Assigned",
        body: "تم تعيين الطلب لمزود آخر.",
        bodyEn: "The request was assigned to another provider.",
        referenceType: "patient_request",
        referenceId: request._id
      }).catch(() => {});
    }

    // 12. Emit domain event (for Phase 10 finance integration)
    domainEvents.emit(domainEvents.EVENT_TYPES.BOOKING_CREATED, {
      bookingId: createdBooking._id,
      requestId: request._id,
      offerId: selectedOffer._id,
      providerId: provider._id,
      patientId: patient._id,
      catalogId: request.catalogId,
      price: selectedOffer.price,
      scheduledAt: createdBooking.scheduledAt,
      status: "confirmed",
      source: "request",
      timestamp: new Date()
    });

    return {
      booking: createdBooking,
      request: {
        id: request._id,
        status: "assigned"
      }
    };

  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
};

module.exports = {
  checkProviderEligibility,
  getAvailableRequests,
  getRequestDetailForProvider,
  applyToRequest,
  getMyApplications,
  getRequestOffers,
  selectOffer
};

