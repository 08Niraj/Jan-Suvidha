import { Router } from 'express';
import { protect, authorize } from '../middleware/auth.js';
import {
  getDepartmentComplaints,
  getDepartmentComplaintById,
  updateComplaintStatus,
  getDepartmentStats,
} from '../controllers/departmentController.js';

const router = Router();

router.get('/stats', protect, authorize('staff'), getDepartmentStats);
router.get('/complaints', protect, authorize('staff'), getDepartmentComplaints);
router.get('/complaints/:id', protect, authorize('staff'), getDepartmentComplaintById);
router.patch('/complaints/:id/status', protect, authorize('staff'), updateComplaintStatus);

export default router;
