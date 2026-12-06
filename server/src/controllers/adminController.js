import Booking from '../models/Booking.js';
import ProviderProfile from '../models/ProviderProfile.js';
import User from '../models/User.js';
import { AppError } from '../middleware/errorHandler.js';
import { createAndEmitNotification } from '../utils/notificationService.js';
import { emitToUser } from '../sockets/socketHandler.js';

/**
 * GET /api/admin/providers
 * List all provider profiles (filterable by verificationStatus).
 */
export async function listProvidersForAdmin(req, res, next) {
  try {
    const { status } = req.query;
    const filter = status ? { verificationStatus: status } : {};

    const providers = await ProviderProfile.find(filter)
      .populate('user', 'name email phone area createdAt')
      .populate('verifiedBy', 'name email')
      .sort({ createdAt: -1 });

    return res.json({ providers });
  } catch (error) {
    return next(error);
  }
}

/**
 * PATCH /api/admin/providers/:id/verify
 * Admin verifies or rejects a provider application.
 */
export async function verifyOrRejectProvider(req, res, next) {
  try {
    const { decision, rejectionReason = '' } = req.body;
    if (!['Verified', 'Rejected'].includes(decision)) {
      throw new AppError('decision must be "Verified" or "Rejected".', 400);
    }

    const profile = await ProviderProfile.findById(req.params.id).populate('user', 'name email');
    if (!profile) {
      throw new AppError('Provider profile not found.', 404);
    }

    profile.verificationStatus = decision;
    profile.verifiedBy = req.user._id;
    profile.verifiedAt = new Date();
    profile.rejectionReason = decision === 'Rejected' ? String(rejectionReason).trim() : '';
    await profile.save();

    await createAndEmitNotification({
      recipient: profile.user._id,
      type: 'PROVIDER_VERIFICATION',
      title: `Provider Verification ${decision}`,
      message:
        decision === 'Verified'
          ? 'Congratulations! Your Sahulat Provider account is now Verified. You can accept jobs.'
          : `Your verification was rejected${profile.rejectionReason ? `: ${profile.rejectionReason}` : '.'}`,
    });

    emitToUser(profile.user._id, 'provider:verification', {
      verificationStatus: decision,
      rejectionReason: profile.rejectionReason,
    });

    return res.json({
      message: `Provider marked as ${decision}.`,
      profile,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/admin/analytics
 * Marketplace analytics: bookings by status, category, area, and simulated revenue.
 */
export async function getAdminAnalytics(_req, res, next) {
  try {
    const [byStatus, byCategory, byArea, revenueStats, totalUsers, pendingProviders] =
      await Promise.all([
        Booking.aggregate([
          { $group: { _id: '$status', count: { $sum: 1 } } },
          { $sort: { count: -1 } },
        ]),
        Booking.aggregate([
          {
            $group: {
              _id: '$category',
              count: { $sum: 1 },
              revenue: {
                $sum: { $cond: [{ $eq: ['$paymentStatus', 'Paid'] }, '$amount', 0] },
              },
            },
          },
          { $sort: { count: -1 } },
        ]),
        Booking.aggregate([
          {
            $group: {
              _id: '$area',
              count: { $sum: 1 },
              revenue: {
                $sum: { $cond: [{ $eq: ['$paymentStatus', 'Paid'] }, '$amount', 0] },
              },
            },
          },
          { $sort: { count: -1 } },
        ]),
        Booking.aggregate([
          {
            $group: {
              _id: null,
              totalBookings: { $sum: 1 },
              paidBookings: {
                $sum: { $cond: [{ $eq: ['$paymentStatus', 'Paid'] }, 1, 0] },
              },
              totalSimulatedRevenue: {
                $sum: { $cond: [{ $eq: ['$paymentStatus', 'Paid'] }, '$amount', 0] },
              },
              grossBookedValue: { $sum: '$amount' },
            },
          },
        ]),
        User.countDocuments(),
        ProviderProfile.countDocuments({ verificationStatus: 'Pending' }),
      ]);

    const summary = revenueStats[0] || {
      totalBookings: 0,
      paidBookings: 0,
      totalSimulatedRevenue: 0,
      grossBookedValue: 0,
    };

    return res.json({
      summary: {
        ...summary,
        totalUsers,
        pendingProviders,
      },
      byStatus: byStatus.map((x) => ({ status: x._id, count: x.count })),
      byCategory: byCategory.map((x) => ({
        category: x._id,
        count: x.count,
        revenue: x.revenue,
      })),
      byArea: byArea.map((x) => ({
        area: x._id,
        count: x.count,
        revenue: x.revenue,
      })),
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/admin/bookings
 * Search and filter all bookings across the marketplace.
 */
export async function listAllBookingsForAdmin(req, res, next) {
  try {
    const { status, category, area, paymentStatus, search } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (category) filter.category = category;
    if (area) filter.area = area;
    if (paymentStatus) filter.paymentStatus = paymentStatus;
    if (search) {
      const regex = new RegExp(String(search).trim(), 'i');
      filter.$or = [{ trackingNumber: regex }, { address: regex }, { area: regex }];
    }

    const bookings = await Booking.find(filter)
      .populate('customer', 'name email phone area')
      .populate('provider', 'name email phone area')
      .populate('service', 'title category basePrice')
      .sort({ createdAt: -1 })
      .limit(200);

    return res.json({ bookings });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/admin/export/csv
 * Stretch goal: Export filtered bookings report as CSV.
 */
export async function exportBookingsCsv(req, res, next) {
  try {
    const { status, category, area } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (category) filter.category = category;
    if (area) filter.area = area;

    const bookings = await Booking.find(filter)
      .populate('customer', 'name email')
      .populate('provider', 'name email')
      .populate('service', 'title')
      .sort({ createdAt: -1 });

    const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const headers = [
      'TrackingNumber',
      'Service',
      'Category',
      'Area',
      'Customer',
      'Provider',
      'Status',
      'PaymentStatus',
      'AmountPKR',
      'ScheduledAt',
      'CreatedAt',
    ];

    const rows = bookings.map((b) =>
      [
        b.trackingNumber,
        b.service?.title || '',
        b.category,
        b.area,
        b.customer?.name || '',
        b.provider?.name || '',
        b.status,
        b.paymentStatus,
        b.amount,
        new Date(b.scheduledAt).toISOString(),
        new Date(b.createdAt).toISOString(),
      ]
        .map(escapeCsv)
        .join(',')
    );

    const csv = [headers.join(','), ...rows].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="sahulat-bookings-report.csv"');
    return res.send(csv);
  } catch (error) {
    return next(error);
  }
}
