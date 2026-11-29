import { Router } from 'express';
import { protect, authorize } from '../middleware/auth.js';
import {
  createComplaint,
  getMyComplaints,
  getComplaintById,
  uploadImage,
} from '../controllers/complaintController.js';

const router = Router();

router.post('/', protect, authorize('citizen'), createComplaint);
router.get('/my', protect, authorize('citizen'), getMyComplaints);
router.post('/upload-image', protect, authorize('citizen'), ...uploadImage);
router.get('/:id', protect, getComplaintById);

export default router;
