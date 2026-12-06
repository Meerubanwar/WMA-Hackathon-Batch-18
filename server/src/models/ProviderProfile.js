import mongoose from 'mongoose';

export const SERVICE_CATEGORIES = [
  'Home Repair',
  'Cleaning',
  'Health & Nursing',
  'Tutoring',
  'Appliance & AC',
  'Electrical & Plumbing',
];

export const VERIFICATION_STATUSES = ['Pending', 'Verified', 'Rejected'];

const documentSchema = new mongoose.Schema(
  {
    docType: { type: String, required: true, trim: true },
    originalName: { type: String, required: true },
    fileUrl: { type: String, required: true },
    storageProvider: { type: String, enum: ['local', 'cloudinary'], default: 'local' },
    publicId: { type: String, default: '' },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const availabilitySlotSchema = new mongoose.Schema(
  {
    dayOfWeek: {
      type: Number,
      min: 0,
      max: 6,
      required: true,
    },
    startTime: { type: String, required: true }, // HH:mm e.g. "09:00"
    endTime: { type: String, required: true },   // HH:mm e.g. "18:00"
  },
  { _id: false }
);

const providerProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    cnicNumber: {
      type: String,
      required: [true, 'CNIC number is required'],
      trim: true,
    },
    serviceCategories: {
      type: [String],
      enum: SERVICE_CATEGORIES,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one service category is required',
      },
    },
    serviceAreas: {
      type: [String],
      default: ['Gulshan-e-Iqbal'],
    },
    experienceYears: {
      type: Number,
      default: 1,
      min: 0,
      max: 50,
    },
    bio: {
      type: String,
      default: '',
      maxlength: 500,
    },
    documents: {
      type: [documentSchema],
      default: [],
    },
    verificationStatus: {
      type: String,
      enum: VERIFICATION_STATUSES,
      default: 'Pending',
      index: true,
    },
    verifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    verifiedAt: {
      type: Date,
      default: null,
    },
    rejectionReason: {
      type: String,
      default: '',
    },
    ratingAvg: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    ratingCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    availabilitySlots: {
      type: [availabilitySlotSchema],
      default: [
        { dayOfWeek: 1, startTime: '09:00', endTime: '19:00' },
        { dayOfWeek: 2, startTime: '09:00', endTime: '19:00' },
        { dayOfWeek: 3, startTime: '09:00', endTime: '19:00' },
        { dayOfWeek: 4, startTime: '09:00', endTime: '19:00' },
        { dayOfWeek: 5, startTime: '09:00', endTime: '19:00' },
        { dayOfWeek: 6, startTime: '10:00', endTime: '17:00' },
      ],
    },
  },
  { timestamps: true }
);

const ProviderProfile = mongoose.model('ProviderProfile', providerProfileSchema);
export default ProviderProfile;
