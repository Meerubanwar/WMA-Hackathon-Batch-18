import Review from '../models/Review.js';
import Booking from '../models/Booking.js';
import ProviderProfile from '../models/ProviderProfile.js';
import { AppError } from '../middleware/errorHandler.js';

/**
 * POST /api/reviews
 * Stretch goal: Customer submits a review for a completed booking and updates provider rating aggregation.
 */
export async function createReview(req, res, next) {
  try {
    const { bookingId, rating, comment = '' } = req.body;
    const numericRating = Number(rating);

    if (!bookingId || !Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
      throw new AppError('bookingId and integer rating between 1 and 5 are required.', 400);
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      throw new AppError('Booking not found.', 404);
    }
    if (String(booking.customer) !== String(req.user._id)) {
      throw new AppError('Access denied. You can only review your own bookings.', 403);
    }
    if (booking.status !== 'Completed') {
      throw new AppError('Only completed bookings can be reviewed.', 400);
    }
    if (booking.review) {
      throw new AppError('You have already reviewed this booking.', 409);
    }

    const review = await Review.create({
      booking: booking._id,
      customer: req.user._id,
      provider: booking.provider,
      rating: numericRating,
      comment: String(comment).trim(),
    });

    booking.review = review._id;
    await booking.save();

    // Aggregate rating on ProviderProfile
    const stats = await Review.aggregate([
      { $match: { provider: booking.provider } },
      {
        $group: {
          _id: '$provider',
          avgRating: { $avg: '$rating' },
          count: { $sum: 1 },
        },
      },
    ]);

    if (stats.length > 0) {
      await ProviderProfile.findOneAndUpdate(
        { user: booking.provider },
        {
          $set: {
            ratingAvg: Number(stats[0].avgRating.toFixed(2)),
            ratingCount: stats[0].count,
          },
        }
      );
    }

    return res.status(201).json({ review });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/reviews/provider/:providerId
 */
export async function getProviderReviews(req, res, next) {
  try {
    const reviews = await Review.find({ provider: req.params.providerId })
      .populate('customer', 'name area')
      .sort({ createdAt: -1 })
      .limit(30);

    return res.json({ reviews });
  } catch (error) {
    return next(error);
  }
}
