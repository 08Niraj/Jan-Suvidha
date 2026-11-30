import path from 'path';
import multer from 'multer';
import Complaint from '../models/Complaint.js';
import ComplaintStatusHistory from '../models/ComplaintStatusHistory.js';
import Department from '../models/Department.js';
import Corporation from '../models/Corporation.js';

/**
 * Multer configuration for image uploads.
 * Uses memoryStorage on Vercel (read-only filesystem) and diskStorage locally/Docker.
 */
const isServerless = Boolean(process.env.VERCEL);

const storage = isServerless
  ? multer.memoryStorage()
  : multer.diskStorage({
      destination: (req, file, cb) => {
        cb(null, 'uploads/');
      },
      filename: (req, file, cb) => {
        const ext = path.extname(file.originalname);
        const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
        cb(null, uniqueName);
      },
    });

const fileFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Only JPEG, PNG, and WebP images are allowed'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
});

/**
 * @desc    Upload a complaint image
 * @route   POST /api/complaints/upload-image
 * @access  Private (citizen)
 */
export const uploadImage = [
  upload.single('image'),
  (req, res, next) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'No image file provided',
        });
      }

      const imageUrl = req.file.buffer
        ? `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`
        : `/uploads/${req.file.filename}`;

      res.status(200).json({
        success: true,
        imageUrl,
      });
    } catch (error) {
      next(error);
    }
  },
];

/**
 * @desc    Create a new complaint
 * @route   POST /api/complaints
 * @access  Private (citizen)
 */
export const createComplaint = async (req, res, next) => {
  try {
    const {
      category,
      originalDescription,
      translatedDescription,
      originalLanguage,
      location,
      aiCategory,
      aiDescription,
      aiConfidence,
      imageUrl,
    } = req.body;

    // Find a default corporation for MVP
    const corporation = await Corporation.findOne();
    if (!corporation) {
      return res.status(500).json({
        success: false,
        message: 'No corporation configured. Please contact administrator.',
      });
    }

    // Find the department that handles this category
    const department = await Department.findOne({
      corporationId: corporation._id,
      supportedCategories: category,
    });

    if (!department) {
      return res.status(400).json({
        success: false,
        message: `No department found for category: ${category}`,
      });
    }

    const complaint = await Complaint.create({
      citizenId: req.user._id,
      corporationId: corporation._id,
      departmentId: department._id,
      category,
      originalDescription,
      translatedDescription,
      originalLanguage,
      location: location
        ? { type: 'Point', coordinates: [location.lng, location.lat] }
        : undefined,
      aiCategory,
      aiDescription,
      aiConfidence,
      imageUrl,
      status: 'PENDING_VERIFICATION',
    });

    // Create initial status history entry
    await ComplaintStatusHistory.create({
      complaintId: complaint._id,
      previousStatus: 'NEW',
      newStatus: 'PENDING_VERIFICATION',
      explanation: 'Complaint submitted and awaiting verification',
      updatedBy: req.user._id,
    });

    const populatedComplaint = await Complaint.findById(complaint._id)
      .populate('departmentId', 'name')
      .populate('corporationId', 'name');

    res.status(201).json({
      success: true,
      complaint: populatedComplaint,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get complaints for the authenticated citizen
 * @route   GET /api/complaints/my
 * @access  Private (citizen)
 */
export const getMyComplaints = async (req, res, next) => {
  try {
    const complaints = await Complaint.find({ citizenId: req.user._id })
      .sort({ createdAt: -1 })
      .populate('departmentId', 'name')
      .populate('corporationId', 'name');

    res.status(200).json({
      success: true,
      count: complaints.length,
      complaints,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get a single complaint by ID
 * @route   GET /api/complaints/:id
 * @access  Private
 */
export const getComplaintById = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Support lookup by _id or complaintId
    const query = id.match(/^[0-9a-fA-F]{24}$/)
      ? { _id: id }
      : { complaintId: id };

    const complaint = await Complaint.findOne(query)
      .populate('citizenId', 'name phone')
      .populate('departmentId', 'name')
      .populate('corporationId', 'name');

    if (!complaint) {
      return res.status(404).json({
        success: false,
        message: 'Complaint not found',
      });
    }

    // Access control: citizens can only see their own complaints
    if (
      req.user.role === 'citizen' &&
      complaint.citizenId._id.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this complaint',
      });
    }

    // Access control: staff can only see complaints in their department
    if (
      req.user.role === 'staff' &&
      complaint.departmentId._id.toString() !== req.user.departmentId.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this complaint',
      });
    }

    // Fetch status history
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
