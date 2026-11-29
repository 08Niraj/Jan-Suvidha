import mongoose from 'mongoose';
import { CATEGORIES } from '../config/categories.js';

const departmentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Department name is required'],
      trim: true,
    },
    corporationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Corporation',
      required: [true, 'Corporation is required'],
    },
    supportedCategories: {
      type: [String],
      validate: {
        validator: function (categories) {
          return categories.every((cat) => CATEGORIES.includes(cat));
        },
        message: (props) =>
          `Invalid category found in supportedCategories: ${props.value}`,
      },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

departmentSchema.index({ name: 1, corporationId: 1 }, { unique: true });

const Department = mongoose.model('Department', departmentSchema);

export default Department;
