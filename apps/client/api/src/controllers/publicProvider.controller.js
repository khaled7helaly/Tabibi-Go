const ProviderProfile = require("../models/ProviderProfile");
const { Service } = require("../models/Service");
const User = require("../models/User");

/**
 * GET /api/providers/public
 * Public, active provider profiles ordered by rating.
 */
const listPublicProviders = async (req, res, next) => {
  try {
    const parsedPage = Number.parseInt(req.query.page, 10);
    const parsedLimit = Number.parseInt(req.query.limit, 10);
    const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;
    const limit = Math.min(100, Math.max(1, Number.isFinite(parsedLimit) && parsedLimit > 0 ? parsedLimit : 20));
    const filter = { isApproved: true };

    const activeProviderUserIds = await User.find({ role: "provider", isActive: true }).distinct("_id");
    filter.userId = { $in: activeProviderUserIds };
    if (req.query.ratedOnly === "true") filter.ratingCount = { $gt: 0 };

    const [providers, total] = await Promise.all([
      ProviderProfile.find(filter)
        .populate("professionId", "name description")
        .select("fullName photoUrl bio yearsOfExperience serviceArea ratingAvg ratingCount professionId createdAt updatedAt")
        .sort({ ratingAvg: -1, ratingCount: -1, createdAt: -1, _id: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      ProviderProfile.countDocuments(filter)
    ]);

    res.status(200).json({
      success: true,
      data: { providers },
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/providers/:id
 * Public provider profile.
 * Approved providers only.
 * Returns public fields only: name, photo, bio, profession, years of experience,
 * service area, published services, and rating.
 * Never returns documents, contact details, or patient data.
 */
const getPublicProviderProfile = async (req, res, next) => {
  try {
    const { id } = req.params;

    const provider = await ProviderProfile.findOne({
      _id: id,
      isApproved: true
    })
      .populate("professionId", "name description")
      .select("fullName photoUrl bio yearsOfExperience serviceArea ratingAvg ratingCount professionId createdAt");

    if (!provider) {
      const error = new Error("Provider not found or not currently active.");
      error.statusCode = 404;
      throw error;
    }

    // Fetch published services from this approved provider
    const publishedServices = await Service.find({
      providerId: provider._id,
      publicationStatus: "published",
      moderationStatus: { $nin: ["rejected", "suspended"] }
    })
      .populate("professionId", "name")
      .populate("catalogId", "name")
      .select("title description price currency durationMinutes serviceAreas");

    res.status(200).json({
      success: true,
      data: {
        provider: {
          id: provider._id,
          fullName: provider.fullName,
          photoUrl: provider.photoUrl,
          bio: provider.bio,
          yearsOfExperience: provider.yearsOfExperience,
          serviceArea: provider.serviceArea,
          ratingAvg: provider.ratingAvg,
          ratingCount: provider.ratingCount,
          profession: provider.professionId
        },
        services: publishedServices
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listPublicProviders,
  getPublicProviderProfile
};
