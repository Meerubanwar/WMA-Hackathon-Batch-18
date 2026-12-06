import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

export const USER_ROLES = ['Customer', 'Provider', 'Admin'];

export const KARACHI_LAHORE_ISLAMABAD_AREAS = [
  'Gulshan-e-Iqbal',
  'DHA Phase 6',
  'Clifton',
  'Johar Town',
  'Model Town',
  'F-7 Markaz',
  'Bahria Town',
  'North Nazimabad',
];

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: USER_ROLES,
      default: 'Customer',
      required: true,
    },
    area: {
      type: String,
      default: 'Gulshan-e-Iqbal',
      trim: true,
    },
    walletBalance: {
      type: Number,
      default: 0,
      min: [0, 'Wallet balance cannot be negative'],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

userSchema.methods.comparePassword = function comparePassword(plainPassword) {
  return bcrypt.compare(plainPassword, this.passwordHash);
};

userSchema.statics.hashPassword = function hashPassword(plainPassword) {
  return bcrypt.hash(plainPassword, 10);
};

userSchema.set('toJSON', {
  transform(_doc, ret) {
    delete ret.passwordHash;
    delete ret.__v;
    return ret;
  },
});

const User = mongoose.model('User', userSchema);
export default User;
