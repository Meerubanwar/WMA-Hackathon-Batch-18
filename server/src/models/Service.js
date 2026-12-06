import mongoose from 'mongoose';
import { SERVICE_CATEGORIES } from './ProviderProfile.js';

const serviceSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Service title is required'],
      trim: true,
      maxlength: 120,
    },
    category: {
      type: String,
      enum: SERVICE_CATEGORIES,
      required: true,
      index: true,
    },
    description: {
      type: String,
      required: true,
      maxlength: 600,
    },
    basePrice: {
      type: Number,
      required: true,
      min: [100, 'Minimum price is PKR 100'],
    },
    durationMinutes: {
      type: Number,
      default: 60,
      min: 15,
      max: 480,
    },
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    area: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

const Service = mongoose.model('Service', serviceSchema);
export default Service;
