import ProviderProfile from '../models/ProviderProfile.js';
import User from '../models/User.js';
import { persistProviderDocuments } from '../config/storage.js';
import { AppError } from '../middleware/errorHandler.js';
import { createAndEmitNotification } from '../utils/notificationService.js';

function parseStringList(value) {
  if (Array.isArray(value)) return value.map((v) => String(v).trim()).filter(Boolean);
  if (typeof value !== 'string') return [];
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed.map((v) => String(v).trim()).filter(Boolean);
  } catch {
    // Fall back to comma-separated string
  }
  return value
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);
}

/**
 * POST /api/providers/apply
 * Provider submits onboarding details and verification documents via Multer.
 */
export async function applyAsProvider(req, res, next) {
  try {
    const { cnicNumber, serviceCategories, serviceAreas, experienceYears, bio, docTypes } = req.body;
    const categories = parseStringList(serviceCategories);
    const areas = parseStringList(serviceAreas);
    const parsedDocTypes = parseStringList(docTypes);

    if (!cnicNumber || categories.length === 0) {
      throw new AppError('CNIC number and at least one service category are required.', 400);
    }

    const uploadedFiles = req.files || [];
    const existing = await ProviderProfile.findOne({ user: req.user._id });
    if (!existing && uploadedFiles.length === 0) {
      throw new AppError('Please upload at least one verification document (CNIC / Certificate).', 400);
    }

    const newDocs = await persistProviderDocuments(uploadedFiles, parsedDocTypes);

    let profile;
    if (existing) {
      existing.cnicNumber = cnicNumber.trim();
      existing.serviceCategories = categories;
      if (areas.length > 0) existing.serviceAreas = areas;
      if (experienceYears !== undefined) existing.experienceYears = Number(experienceYears) || 0;
      if (bio !== undefined) existing.bio = String(bio).trim();
      if (newDocs.length > 0) {
        existing.documents.push(...newDocs);
        existing.verificationStatus = 'Pending';
        existing.rejectionReason = '';
      }
      profile = await existing.save();
    } else {
      profile = await ProviderProfile.create({
        user: req.user._id,
        cnicNumber: cnicNumber.trim(),
        serviceCategories: categories,
        serviceAreas: areas.length > 0 ? areas : [req.user.area || 'Gulshan-e-Iqbal'],
        experienceYears: Number(experienceYears) || 1,
        bio: bio ? String(bio).trim() : '',
        documents: newDocs,
        verificationStatus: 'Pending',
      });
    }

    // Notify admins of new/updated verification application
    const admins = await User.find({ role: 'Admin', isActive: true }).select('_id');
    await Promise.all(
      admins.map((admin) =>
        createAndEmitNotification({
          recipient: admin._id,
          type: 'PROVIDER_VERIFICATION',
          title: 'New Provider Verification Request',
          message: `${req.user.name} submitted verification documents (${categories.join(', ')}).`,
        })
      )
    );

    return res.status(existing ? 200 : 201).json({
      message: 'Provider application submitted for admin review.',
      profile,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/providers/me
 */
export async function getMyProviderProfile(req, res, next) {
  try {
    const profile = await ProviderProfile.findOne({ user: req.user._id }).populate(
      'verifiedBy',
      'name email'
    );
    return res.json({ profile });
  } catch (error) {
    return next(error);
  }
}

/**
 * PUT /api/providers/availability
 * Stretch goal: update weekly availability slots for slot-conflict validation.
 */
export async function updateAvailability(req, res, next) {
  try {
    const { availabilitySlots } = req.body;
    if (!Array.isArray(availabilitySlots)) {
      throw new AppError('availabilitySlots array is required.', 400);
    }

    const profile = await ProviderProfile.findOne({ user: req.user._id });
    if (!profile) {
      throw new AppError('Provider profile not found.', 404);
    }

    profile.availabilitySlots = availabilitySlots;
    await profile.save();

    return res.json({
      message: 'Availability schedule updated.',
      availabilitySlots: profile.availabilitySlots,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/providers/verified
 * Public list of verified providers with rating summary & availability.
 */
export async function listVerifiedProviders(_req, res, next) {
  try {
    const profiles = await ProviderProfile.find({ verificationStatus: 'Verified' })
      .populate('user', 'name area phone')
      .select('-documents');
    return res.json({ providers: profiles });
  } catch (error) {
    return next(error);
  }
}
