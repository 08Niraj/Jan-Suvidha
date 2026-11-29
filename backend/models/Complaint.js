import mongoose from 'mongoose';
import { CATEGORIES } from '../config/categories.js';

const complaintSchema = new mongoose.Schema(
  {
    complaintId: {
      type: String,
      required: true,
      unique: true,
    },
    citizenId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Citizen is required'],
    },
    corporationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Corporation',
    },
    departmentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
    },
    originalDescription: {
      type: String,
      trim: true,
    },
    translatedDescription: {
      type: String,
      trim: true,
    },
    originalLanguage: {
      type: String,
      default: 'en',
    },
    imageUrl: {
      type: String,
    },
    category: {
      type: String,
      enum: CATEGORIES,
      required: [true, 'Category is required'],
    },
    aiCategory: {
      type: String,
    },
    aiDescription: {
      type: String,
    },
    aiConfidence: {
      type: Number,
      min: 0,
      max: 1,
    },
    location: {
      type: {
        type: String,
        default: 'Point',
      },
      coordinates: {
        type: [Number],
      },
    },
    locationAddress: {
      type: String,
      trim: true,
    },
    status: {
      type: String,
      enum: ['PENDING_VERIFICATION', 'IN_PROCESS', 'RESOLVED', 'REJECTED'],
      default: 'PENDING_VERIFICATION',
    },
  },
  { timestamps: true }
);

// Generate complaintId on new documents: JS-YYMMDD-XXXX
complaintSchema.pre('validate', function (next) {
  if (this.isNew && !this.complaintId) {
    const now = new Date();
    const yy = String(now.getFullYear()).slice(-2);
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');

    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let random = '';
    for (let i = 0; i < 4; i++) {
      random += chars.charAt(Math.floor(Math.random() * chars.length));
    }

    this.complaintId = `JS-${yy}${mm}${dd}-${random}`;
  }
  next();
});

complaintSchema.index({ citizenId: 1 });
complaintSchema.index({ corporationId: 1 });
complaintSchema.index({ departmentId: 1 });
complaintSchema.index({ status: 1 });

const Complaint = mongoose.model('Complaint', complaintSchema);

export default Complaint;
