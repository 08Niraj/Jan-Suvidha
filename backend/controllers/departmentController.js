import Complaint from '../models/Complaint.js';
import ComplaintStatusHistory from '../models/ComplaintStatusHistory.js';

/**
 * @desc    Get complaints for the staff's department
 * @route   GET /api/department/complaints
 * @access  Private (staff)
 */
export const getDepartmentComplaints = async (req, res, next) => {
  try {
    const { status, category, fromDate, toDate, location, page = 1, limit = 20 } = req.query;
    const departmentId = req.user.departmentId;

    const filter = { departmentId };

    if (status) {
      filter.status = status;
    }

    if (category) {
      filter.category = category;
    }

    if (fromDate || toDate) {
      filter.createdAt = {};
      if (fromDate) filter.createdAt.$gte = new Date(fromDate);
      if (toDate) {
        const end = new Date(toDate);
        end.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = end;
      }
    }

    if (location && location.trim()) {
      filter.locationAddress = { $regex: location.trim(), $options: 'i' };
    }

    const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);
    const limitNum = parseInt(limit, 10);

    const [complaints, total] = await Promise.all([
      Complaint.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .populate('citizenId', 'name phone'),
      Complaint.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      count: complaints.length,
      total,
      page: parseInt(page, 10),
      pages: Math.ceil(total / limitNum),
      complaints,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get a single department complaint by ID
 * @route   GET /api/department/complaints/:id
 * @access  Private (staff)
 */
export const getDepartmentComplaintById = async (req, res, next) => {
  try {
    const complaint = await Complaint.findById(req.params.id)
      .populate('citizenId', 'name phone')
      .populate('departmentId', 'name')
      .populate('corporationId', 'name');

    if (!complaint) {
      return res.status(404).json({
        success: false,
        message: 'Complaint not found',
      });
    }

    // Verify complaint belongs to staff's department
    if (complaint.departmentId._id.toString() !== req.user.departmentId.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this complaint',
      });
    }

    const statusHistory = await ComplaintStatusHistory.find({
      complaintId: complaint._id,
    })
      .sort({ createdAt: -1 })
      .populate('updatedBy', 'name');

    res.status(200).json({
      success: true,
      complaint,
      statusHistory,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update complaint status
 * @route   PATCH /api/department/complaints/:id/status
 * @access  Private (staff)
 */
export const updateComplaintStatus = async (req, res, next) => {
  try {
    const { newStatus, explanation } = req.body;

    if (!newStatus) {
      return res.status(400).json({
        success: false,
        message: 'newStatus is required',
      });
    }

    // Explanation required for RESOLVED and REJECTED
    if (
      ['RESOLVED', 'REJECTED'].includes(newStatus) &&
      (!explanation || !explanation.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: `Explanation is required when setting status to ${newStatus}`,
      });
    }

    const complaint = await Complaint.findById(req.params.id);

    if (!complaint) {
      return res.status(404).json({
        success: false,
        message: 'Complaint not found',
      });
    }

    // Verify complaint belongs to staff's department
    if (complaint.departmentId.toString() !== req.user.departmentId.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this complaint',
      });
    }

    const previousStatus = complaint.status;

    // Create status history entry
    await ComplaintStatusHistory.create({
      complaintId: complaint._id,
      previousStatus,
      newStatus,
      explanation: explanation || '',
      updatedBy: req.user._id,
    });

    // Update complaint status
    complaint.status = newStatus;
    await complaint.save();

    const updatedComplaint = await Complaint.findById(complaint._id)
      .populate('citizenId', 'name phone')
      .populate('departmentId', 'name')
      .populate('corporationId', 'name');

    res.status(200).json({
      success: true,
      complaint: updatedComplaint,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get department statistics
 * @route   GET /api/department/stats
 * @access  Private (staff)
 */
export const getDepartmentStats = async (req, res, next) => {
  try {
    const departmentId = req.user.departmentId;

    const [total, pending, inProcess, resolved, rejected] = await Promise.all([
      Complaint.countDocuments({ departmentId }),
      Complaint.countDocuments({ departmentId, status: 'PENDING_VERIFICATION' }),
      Complaint.countDocuments({ departmentId, status: 'IN_PROCESS' }),
      Complaint.countDocuments({ departmentId, status: 'RESOLVED' }),
      Complaint.countDocuments({ departmentId, status: 'REJECTED' }),
    ]);

    res.status(200).json({
      success: true,
      stats: {
        total,
        pending,
        inProcess,
        resolved,
        rejected,
      },
    });
  } catch (error) {
    next(error);
  }
};
