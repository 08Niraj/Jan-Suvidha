import mongoose from 'mongoose';

const complaintStatusHistorySchema = new mongoose.Schema(
  {
    complaintId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Complaint',
      required: [true, 'Complaint reference is required'],
    },
    previousStatus: {
      type: String,
      required: [true, 'Previous status is required'],
    },
    newStatus: {
      type: String,
      required: [true, 'New status is required'],
    },
    explanation: {
      type: String,
      required: [true, 'Explanation is required'],
      trim: true,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Updated by user is required'],
    },
  },
  { timestamps: true }
);

complaintStatusHistorySchema.index({ complaintId: 1 });

const ComplaintStatusHistory = mongoose.model(
  'ComplaintStatusHistory',
  complaintStatusHistorySchema
);

export default ComplaintStatusHistory;
