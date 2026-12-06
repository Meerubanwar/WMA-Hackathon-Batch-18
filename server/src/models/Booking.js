import mongoose from 'mongoose';

export const BOOKING_STATUSES = [
  'Requested',
  'Accepted',
  'On the way',
  'In Progress',
  'Completed',
  'Cancelled',
];

export const PAYMENT_STATUSES = ['Unpaid', 'Paid', 'Refunded'];

const statusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: BOOKING_STATUSES,
      required: true,
      immutable: true,
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      immutable: true,
    },
    changedByRole: {
      type: String,
      enum: ['Customer', 'Provider', 'Admin'],
      required: true,
      immutable: true,
    },
    note: {
      type: String,
      default: '',
      immutable: true,
    },
    changedAt: {
      type: Date,
      default: Date.now,
      immutable: true,
    },
  },
  { _id: true }
);

const bookingSchema = new mongoose.Schema(
  {
    trackingNumber: {
      type: String,
      required: true,
      unique: true,
      immutable: true,
      index: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      immutable: true,
      index: true,
    },
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      immutable: true,
      index: true,
    },
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: true,
      immutable: true,
    },
    category: {
      type: String,
      required: true,
      immutable: true,
      index: true,
    },
    area: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    address: {
      type: String,
      required: [true, 'Service address is required'],
      trim: true,
      maxlength: 300,
    },
    scheduledAt: {
      type: Date,
      required: [true, 'Scheduled date and time is required'],
    },
    durationMinutes: {
      type: Number,
      default: 60,
      immutable: true,
    },
    notes: {
      type: String,
      default: '',
      maxlength: 400,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
      immutable: true,
    },
    paymentStatus: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: 'Unpaid',
    },
    status: {
      type: String,
      enum: BOOKING_STATUSES,
      default: 'Requested',
      index: true,
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: [],
    },
    review: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Review',
      default: null,
    },
  },
  { timestamps: true }
);

// Track original history snapshot on load so existing entries can never be edited or removed.
bookingSchema.post('init', function recordOriginalHistory() {
  this._originalHistorySnapshot = this.statusHistory.map((item) => ({
    status: item.status,
    changedBy: String(item.changedBy),
    changedByRole: item.changedByRole,
    note: item.note,
    changedAt: item.changedAt ? new Date(item.changedAt).getTime() : null,
  }));
});

bookingSchema.pre('save', function enforceAppendOnlyHistory(next) {
  if (!this.isNew && Array.isArray(this._originalHistorySnapshot)) {
    const prev = this._originalHistorySnapshot;
    if (this.statusHistory.length < prev.length) {
      return next(new Error('Booking status history is append-only and cannot be shortened'));
    }
    for (let i = 0; i < prev.length; i += 1) {
      const curr = this.statusHistory[i];
      const orig = prev[i];
      const currTime = curr?.changedAt ? new Date(curr.changedAt).getTime() : null;
      if (
        !curr ||
        curr.status !== orig.status ||
        String(curr.changedBy) !== orig.changedBy ||
        curr.changedByRole !== orig.changedByRole ||
        curr.note !== orig.note ||
        currTime !== orig.changedAt
      ) {
        return next(new Error('Existing booking status history entries are immutable'));
      }
    }
  }
  return next();
});

const Booking = mongoose.model('Booking', bookingSchema);
export default Booking;
