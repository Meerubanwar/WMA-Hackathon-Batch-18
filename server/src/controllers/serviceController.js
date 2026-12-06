import Service from '../models/Service.js';
import ProviderProfile from '../models/ProviderProfile.js';
import { AppError } from '../middleware/errorHandler.js';

/**
 * GET /api/services
 * Browse services with verified provider badge & rating metadata attached.
 */
export async function listServices(req, res, next) {
  try {
    const { category, area, search, providerId } = req.query;
    const filter = { isActive: true };

    if (category) filter.category = category;
    if (area) filter.area = area;
    if (providerId) filter.provider = providerId;
    if (search) {
      const regex = new RegExp(String(search).trim(), 'i');
      filter.$or = [{ title: regex }, { description: regex }, { category: regex }];
    }

    const services = await Service.find(filter)
      .populate('provider', 'name area')
      .sort({ createdAt: -1 })
      .lean();

    const providerIds = [...new Set(services.map((s) => String(s.provider?._id || s.provider)))];
    const profiles = await ProviderProfile.find({ user: { $in: providerIds } })
      .select('user verificationStatus ratingAvg ratingCount experienceYears availabilitySlots')
      .lean();

    const profileMap = new Map(profiles.map((p) => [String(p.user), p]));

    const enriched = services
      .map((svc) => {
        const pid = String(svc.provider?._id || svc.provider);
        const profile = profileMap.get(pid);
        return {
          ...svc,
          providerProfile: profile
            ? {
                verificationStatus: profile.verificationStatus,
                isVerified: profile.verificationStatus === 'Verified',
                ratingAvg: profile.ratingAvg,
                ratingCount: profile.ratingCount,
                experienceYears: profile.experienceYears,
                availabilitySlots: profile.availabilitySlots,
              }
            : { verificationStatus: 'Pending', isVerified: false, ratingAvg: 0, ratingCount: 0 },
        };
      })
      .filter((svc) => svc.providerProfile.isVerified || req.user?.role === 'Admin');

    return res.json({ services: enriched });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/services
 * Verified Provider or Admin creates a service offering.
 */
export async function createService(req, res, next) {
  try {
    const { title, category, description, basePrice, durationMinutes, area, providerId } = req.body;

    if (!title || !category || !description || !basePrice) {
      throw new AppError('Title, category, description, and basePrice are required.', 400);
    }

    const targetProviderId =
      req.user.role === 'Admin' && providerId ? providerId : req.user._id;

    if (req.user.role === 'Provider') {
      const profile = req.providerProfile;
      if (!profile.serviceCategories.includes(category)) {
        throw new AppError(
          `You are not onboarded for category "${category}". Allowed: ${profile.serviceCategories.join(', ')}`,
          403
        );
      }
    }

    const service = await Service.create({
      title: title.trim(),
      category,
      description: description.trim(),
      basePrice: Number(basePrice),
      durationMinutes: Number(durationMinutes) || 60,
      provider: targetProviderId,
      area: area || req.user.area || 'Gulshan-e-Iqbal',
    });

    return res.status(201).json({ service });
  } catch (error) {
    return next(error);
  }
}
