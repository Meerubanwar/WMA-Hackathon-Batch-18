import Booking from '../models/Booking.js';
import Service from '../models/Service.js';
import ProviderProfile from '../models/ProviderProfile.js';
import { AppError } from '../middleware/errorHandler.js';
import { canAccessBooking } from '../middleware/rbac.js';
import { validateBookingTransition } from '../utils/bookingStateMachine.js';
import { generateTrackingNumber } from '../utils/trackingNumber.js';
import { createAndEmitNotification } from '../utils/notificationService.js';
import { emitToRole, emitToUser } from '../sockets/socketHandler.js';

function timeToMinutes(hhmm) {
  const [h, m] = String(hhmm).split(':').map(Number);
  return h * 60 + m;
}

/**
 * Verify provider weekly availability and check overlapping bookings (stretch goal).
 */
async function ensureSlotAvailable(providerId, providerProfile, scheduledAt, durationMinutes) {
  const start = new Date(scheduledAt);
  if (Number.isNaN(start.getTime())) {
    throw new AppError('Invalid scheduledAt date/time.', 400);
  }
  if (start.getTime() < Date.now() - 5 * 60 * 1000) {
    throw new AppError('Scheduled time must be in the future.', 400);
  }

  const day = start.getDay();
  const minutesOfDay = start.getHours() * 60 + start.getMinutes();
  const endMinutes = minutesOfDay + durationMinutes;

  if (Array.isArray(providerProfile.availabilitySlots) && providerProfile.availabilitySlots.length > 0) {
    const daySlots = providerProfile.availabilitySlots.filter((s) => s.dayOfWeek === day);
    const fitsSlot = daySlots.some(
      (s) => minutesOfDay >= timeToMinutes(s.startTime) && endMinutes <= timeToMinutes(s.endTime)
    );
    if (!fitsSlot) {
      throw new AppError(
        'Selected time is outside the provider availability calendar for that day.',
        409
      );
    }
  }

  const end = new Date(start.getTime() + durationMinutes * 60 * 1000);
  const windowStart = new Date(start.getTime() - 4 * 60 * 60 * 1000);

  const nearbyBookings = await Booking.find({
    provider: providerId,
    status: { $nin: ['Cancelled', 'Completed'] },
    scheduledAt: { $gte: windowStart, $lt: end },
  }).select('scheduledAt durationMinutes trackingNumber');

  for (const existing of nearbyBookings) {
    const exStart = new Date(existing.scheduledAt).getTime();
    const exEnd = exStart + (existing.durationMinutes || 60) * 60 * 1000;
    if (start.getTime() < exEnd && end.getTime() > exStart) {
      throw new AppError(
        `Provider already has an overlapping booking (${existing.trackingNumber}) around this slot.`,
        409
      );
    }
  }
}

/**
 * POST /api/bookings
 * Customer creates a booking. Ownership & price are enforced strictly on backend.
 */
export async function createBooking(req, res, next) {
  try {
    const { serviceId, address, area, scheduledAt, notes } = req.body;
    if (!serviceId || !address || !scheduledAt) {
      throw new AppError('serviceId, address, and scheduledAt are required.', 400);
    }

    const service = await Service.findById(serviceId);
    if (!service || !service.isActive) {
      throw new AppError('Selected service is unavailable.', 404);
    }

    const providerProfile = await ProviderProfile.findOne({ user: service.provider });
    if (!providerProfile || providerProfile.verificationStatus !== 'Verified') {
      throw new AppError('Cannot book an unverified provider.', 400);
    }

    await ensureSlotAvailable(
      service.provider,
      providerProfile,
      scheduledAt,
      service.durationMinutes || 60
    );

    const trackingNumber = await generateTrackingNumber();

    const booking = await Booking.create({
      trackingNumber,
      customer: req.user._id,
      provider: service.provider,
      service: service._id,
      category: service.category,
      area: area || req.user.area || service.area,
      address: address.trim(),
      scheduledAt: new Date(scheduledAt),
      durationMinutes: service.durationMinutes || 60,
      notes: notes ? String(notes).trim() : '',
      amount: service.basePrice,
      paymentStatus: 'Unpaid',
      status: 'Requested',
      statusHistory: [
        {
          status: 'Requested',
          changedBy: req.user._id,
          changedByRole: 'Customer',
          note: 'Booking requested by customer',
          changedAt: new Date(),
        },
      ],
    });

    const populated = await Booking.findById(booking._id)
      .populate('customer', 'name phone area')
      .populate('provider', 'name phone area')
      .populate('service', 'title category basePrice durationMinutes');

    await createAndEmitNotification({
      recipient: service.provider,
      type: 'BOOKING_CREATED',
      title: `New Job Alert: ${trackingNumber}`,
      message: `${req.user.name} requested "${service.title}" in ${populated.area}.`,
      booking: booking._id,
    });

    emitToUser(service.provider, 'booking:new', { booking: populated });
    emitToRole('Admin', 'booking:new', { booking: populated });

    return res.status(201).json({ booking: populated });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/bookings
 * Scoped strictly by authenticated user's role.
 */
export async function listBookings(req, res, next) {
  try {
    const { status, category, area, search } = req.query;
    const filter = {};

    if (req.user.role === 'Customer') {
      filter.customer = req.user._id;
    } else if (req.user.role === 'Provider') {
      filter.provider = req.user._id;
    }

    if (status) filter.status = status;
    if (category) filter.category = category;
    if (area) filter.area = area;
    if (search) {
      const regex = new RegExp(String(search).trim(), 'i');
      filter.$or = [{ trackingNumber: regex }, { address: regex }, { area: regex }];
    }

    const bookings = await Booking.find(filter)
      .populate('customer', 'name email phone area')
      .populate('provider', 'name email phone area')
      .populate('service', 'title category basePrice durationMinutes')
      .populate('review', 'rating comment createdAt')
      .sort({ createdAt: -1 });

    return res.json({ bookings });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/bookings/:id
 */
export async function getBookingById(req, res, next) {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('customer', 'name email phone area')
      .populate('provider', 'name email phone area')
      .populate('service', 'title category basePrice durationMinutes description')
      .populate('review', 'rating comment createdAt')
      .populate('statusHistory.changedBy', 'name role');

    if (!booking) {
      throw new AppError('Booking not found.', 404);
    }
    if (!canAccessBooking(booking, req.user)) {
      throw new AppError('Access denied to this booking.', 403);
    }

    const providerProfile = await ProviderProfile.findOne({ user: booking.provider._id }).select(
      'verificationStatus ratingAvg ratingCount'
    );

    return res.json({ booking, providerProfile });
  } catch (error) {
    return next(error);
  }
}

/**
 * PATCH /api/bookings/:id/status
 * Enforces ownership, provider verification, state machine transitions, and append-only history.
 */
export async function updateBookingStatus(req, res, next) {
  try {
    const { status: nextStatus, note = '' } = req.body;
    if (!nextStatus) {
      throw new AppError('Target status is required.', 400);
    }

    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      throw new AppError('Booking not found.', 404);
    }

    if (!canAccessBooking(booking, req.user)) {
      throw new AppError('Access denied. You do not own this booking.', 403);
    }

    if (req.user.role === 'Provider') {
      const profile = await ProviderProfile.findOne({ user: req.user._id });
      if (!profile || profile.verificationStatus !== 'Verified') {
        throw new AppError('Verified provider status required to manage bookings.', 403);
      }
    }

    const transition = validateBookingTransition(booking.status, nextStatus, req.user.role);
    if (!transition.valid) {
      throw new AppError(transition.reason, 400);
    }

    booking.status = nextStatus;
    booking.statusHistory.push({
      status: nextStatus,
      changedBy: req.user._id,
      changedByRole: req.user.role,
      note: String(note || `Status updated to ${nextStatus}`).trim(),
      changedAt: new Date(),
    });

    await booking.save();

    const populated = await Booking.findById(booking._id)
      .populate('customer', 'name email phone area')
      .populate('provider', 'name email phone area')
      .populate('service', 'title category basePrice durationMinutes')
      .populate('statusHistory.changedBy', 'name role');

    const notifyUserId =
      req.user.role === 'Customer' ? booking.provider : booking.customer;

    await createAndEmitNotification({
      recipient: notifyUserId,
      type: 'BOOKING_STATUS',
      title: `${booking.trackingNumber} is now ${nextStatus}`,
      message: `${req.user.name} (${req.user.role}) updated booking ${booking.trackingNumber} to ${nextStatus}.`,
      booking: booking._id,
    });

    emitToUser(booking.customer, 'booking:updated', { booking: populated });
    emitToUser(booking.provider, 'booking:updated', { booking: populated });
    emitToRole('Admin', 'booking:updated', { booking: populated });

    return res.json({ booking: populated });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/bookings/track/:trackingNumber
 * Public limited tracking endpoint for QR code scans.
 */
export async function trackBookingPublic(req, res, next) {
  try {
    const trackingNumber = String(req.params.trackingNumber || '').toUpperCase().trim();
    const booking = await Booking.findOne({ trackingNumber })
      .populate('service', 'title category')
      .populate('provider', 'name')
      .select('trackingNumber status category area scheduledAt paymentStatus statusHistory createdAt');

    if (!booking) {
      throw new AppError('Tracking number not found.', 404);
    }

    return res.json({
      tracking: {
        trackingNumber: booking.trackingNumber,
        status: booking.status,
        paymentStatus: booking.paymentStatus,
        category: booking.category,
        serviceTitle: booking.service?.title || 'Sahulat Service',
        providerName: booking.provider?.name || 'Verified Sahulat Partner',
        area: booking.area,
        scheduledAt: booking.scheduledAt,
        timeline: booking.statusHistory.map((h) => ({
          status: h.status,
          role: h.changedByRole,
          note: h.note,
          changedAt: h.changedAt,
        })),
      },
    });
  } catch (error) {
    return next(error);
  }
}
