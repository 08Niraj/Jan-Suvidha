import mongoose from 'mongoose';

const corporationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Corporation name is required'],
      unique: true,
      trim: true,
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
    },
    state: {
      type: String,
      required: [true, 'State is required'],
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

const Corporation = mongoose.model('Corporation', corporationSchema);

export default Corporation;
