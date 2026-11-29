import { Router } from 'express';
import {
  register,
  registerValidation,
  login,
  loginValidation,
  getMe,
} from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.post('/register', registerValidation, register);
router.post('/login', loginValidation, login);
router.get('/me', protect, getMe);

export default router;
