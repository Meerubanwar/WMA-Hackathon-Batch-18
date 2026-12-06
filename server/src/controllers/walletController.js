import User from '../models/User.js';
import Booking from '../models/Booking.js';
import WalletTransaction from '../models/WalletTransaction.js';
import { AppError } from '../middleware/errorHandler.js';
import { canAccessBooking } from '../middleware/rbac.js';
import { generateReceiptNumber } from '../utils/trackingNumber.js';
import { createAndEmitNotification } from '../utils/notificationService.js';
import { emitToRole, emitToUser } from '../sockets/socketHandler.js';

/**
 * GET /api/wallet
 * Returns authenticated user's wallet balance and transaction ledger.
 */
export async function getWallet(req, res, next) {
  try {
    const transactions = await WalletTransaction.find({ user: req.user._id })
      .populate('booking', 'trackingNumber category amount status')
      .sort({ createdAt: -1 })
      .limit(50);

    return res.json({
      walletBalance: req.user.walletBalance,
      currency: 'PKR',
      transactions,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/wallet/topup
 * Simulated wallet top-up for Customer testing & demo.
 */
export async function topUpWallet(req, res, next) {
  try {
    const amount = Number(req.body.amount);
    if (!Number.isFinite(amount) || amount < 100 || amount > 100000) {
      throw new AppError('Top-up amount must be between PKR 100 and PKR 100,000.', 400);
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $inc: { walletBalance: amount } },
      { new: true }
    );

    const balanceAfter = updatedUser.walletBalance;
    const balanceBefore = balanceAfter - amount;
    const receiptNumber = await generateReceiptNumber();

    const transaction = await WalletTransaction.create({
      user: req.user._id,
      type: 'TopUp',
      amount,
      balanceBefore,
      balanceAfter,
      receiptNumber,
      description: 'Simulated Sahulat Wallet Top-Up',
    });

    return res.status(201).json({
      message: `Added PKR ${amount.toLocaleString()} to your Sahulat Wallet.`,
      walletBalance: balanceAfter,
      transaction,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/wallet/pay/:bookingId
 * Idempotent simulated wallet payment for a booking.
 */
export async function payBookingFromWallet(req, res, next) {
  const idempotencyKey = String(
    req.headers['idempotency-key'] || req.body?.idempotencyKey || ''
  ).trim();

  if (!idempotencyKey) {
    return next(new AppError('Idempotency-Key header or idempotencyKey body field is required.', 400));
  }

  let debitedUser = null;
  let bookingMarkedPaid = false;

  try {
    // 1. Check idempotent replay first
    const existingTx = await WalletTransaction.findOne({
      user: req.user._id,
      idempotencyKey,
    }).populate('booking');

    if (existingTx) {
      const freshUser = await User.findById(req.user._id);
      return res.json({
        idempotentReplay: true,
        message: 'Payment already processed for this idempotency key (no duplicate charge).',
        walletBalance: freshUser.walletBalance,
        transaction: existingTx,
        booking: existingTx.booking,
      });
    }

    // 2. Validate booking ownership & payable state
    const booking = await Booking.findById(req.params.bookingId)
      .populate('service', 'title category')
      .populate('provider', 'name');

    if (!booking) {
      throw new AppError('Booking not found.', 404);
    }
    if (String(booking.customer) !== String(req.user._id)) {
      throw new AppError('Access denied. Only the booking customer can pay for this booking.', 403);
    }
    if (booking.status === 'Cancelled') {
      throw new AppError('Cannot pay for a cancelled booking.', 400);
    }
    if (booking.paymentStatus === 'Paid') {
      throw new AppError('This booking has already been paid.', 409);
    }

    // 3. Atomic balance deduction (prevents overdraft & concurrent double debit)
    debitedUser = await User.findOneAndUpdate(
      { _id: req.user._id, walletBalance: { $gte: booking.amount } },
      { $inc: { walletBalance: -booking.amount } },
      { new: true }
    );

    if (!debitedUser) {
      throw new AppError(
        `Insufficient Sahulat Wallet balance. Required: PKR ${booking.amount.toLocaleString()}.`,
        400
      );
    }

    // 4. Atomic booking payment flag transition
    const updatedBooking = await Booking.findOneAndUpdate(
      { _id: booking._id, paymentStatus: 'Unpaid' },
      { $set: { paymentStatus: 'Paid' } },
      { new: true }
    )
      .populate('customer', 'name email phone area')
      .populate('provider', 'name email phone area')
      .populate('service', 'title category basePrice durationMinutes');

    if (!updatedBooking) {
      // Roll back balance deduction if booking was paid concurrently
      await User.findByIdAndUpdate(req.user._id, { $inc: { walletBalance: booking.amount } });
      debitedUser = null;
      throw new AppError('Booking payment was already processed.', 409);
    }
    bookingMarkedPaid = true;

    const receiptNumber = await generateReceiptNumber();
    const customerBalanceAfter = debitedUser.walletBalance;
    const customerBalanceBefore = customerBalanceAfter + booking.amount;

    const transaction = await WalletTransaction.create({
      user: req.user._id,
      booking: booking._id,
      type: 'Debit',
      amount: booking.amount,
      balanceBefore: customerBalanceBefore,
      balanceAfter: customerBalanceAfter,
      idempotencyKey,
      receiptNumber,
      description: `Payment for ${booking.trackingNumber} (${booking.service?.title || booking.category})`,
    });

    // Credit provider simulated earnings ledger
    const updatedProvider = await User.findByIdAndUpdate(
      booking.provider._id || booking.provider,
      { $inc: { walletBalance: booking.amount } },
      { new: true }
    );
    if (updatedProvider) {
      await WalletTransaction.create({
        user: updatedProvider._id,
        booking: booking._id,
        type: 'Credit',
        amount: booking.amount,
        balanceBefore: updatedProvider.walletBalance - booking.amount,
        balanceAfter: updatedProvider.walletBalance,
        description: `Earnings for ${booking.trackingNumber}`,
      });
    }

    await createAndEmitNotification({
      recipient: booking.provider._id || booking.provider,
      type: 'PAYMENT_SUCCESS',
      title: `Payment Received: ${booking.trackingNumber}`,
      message: `Customer paid PKR ${booking.amount.toLocaleString()} via Sahulat Wallet (Receipt ${receiptNumber}).`,
      booking: booking._id,
    });

    emitToUser(booking.customer, 'booking:updated', { booking: updatedBooking });
    emitToUser(booking.provider._id || booking.provider, 'booking:updated', { booking: updatedBooking });
    emitToRole('Admin', 'booking:updated', { booking: updatedBooking });

    return res.status(201).json({
      idempotentReplay: false,
      message: 'Payment completed via Sahulat Wallet.',
      walletBalance: customerBalanceAfter,
      transaction,
      booking: updatedBooking,
    });
  } catch (error) {
    // Handle rare simultaneous duplicate idempotencyKey race
    if (error?.code === 11000 && idempotencyKey) {
      if (debitedUser) {
        const amt = debitedUser.walletBalance;
        // Look up booking amount safely if needed
        const tx = await WalletTransaction.findOne({ user: req.user._id, idempotencyKey }).populate(
          'booking'
        );
        if (tx) {
          await User.findByIdAndUpdate(req.user._id, { $inc: { walletBalance: tx.amount } });
          if (bookingMarkedPaid) {
            // Booking already Paid by the winning request; do not revert
          }
          const freshUser = await User.findById(req.user._id);
          return res.json({
            idempotentReplay: true,
            message: 'Payment already processed for this idempotency key.',
            walletBalance: freshUser.walletBalance,
            transaction: tx,
            booking: tx.booking,
          });
        }
        void amt;
      }
    }
    return next(error);
  }
}

/**
 * GET /api/wallet/receipt/:bookingId
 * Returns detailed receipt data for a paid booking (with RBAC/ownership check).
 */
export async function getBookingReceipt(req, res, next) {
  try {
    const booking = await Booking.findById(req.params.bookingId)
      .populate('customer', 'name email phone area')
      .populate('provider', 'name email phone area')
      .populate('service', 'title category basePrice durationMinutes');

    if (!booking) {
      throw new AppError('Booking not found.', 404);
    }
    if (!canAccessBooking(booking, req.user)) {
      throw new AppError('Access denied to this receipt.', 403);
    }

    const transaction = await WalletTransaction.findOne({
      booking: booking._id,
      type: 'Debit',
    });

    if (!transaction) {
      throw new AppError('No payment receipt found for this booking yet.', 404);
    }

    return res.json({
      receipt: {
        receiptNumber: transaction.receiptNumber,
        paidAt: transaction.createdAt,
        amount: transaction.amount,
        currency: 'PKR',
        idempotencyKey: transaction.idempotencyKey,
        balanceBefore: transaction.balanceBefore,
        balanceAfter: transaction.balanceAfter,
        booking,
      },
    });
  } catch (error) {
    return next(error);
  }
}
