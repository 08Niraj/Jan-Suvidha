import express from 'express';
import rateLimit from 'express-rate-limit';
import { protect } from '../middleware/auth.js';
import {
  analyseImage,
  speechToText,
  textToSpeech,
  statusAssistant,
  getAiStatus,
} from '../controllers/aiController.js';

const router = express.Router();

const aiRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many AI requests. Please wait a minute and try again.',
  },
});

router.use(protect, aiRateLimiter);

router.get('/status', getAiStatus);
router.post('/analyse-image', analyseImage);
router.post('/speech-to-text', speechToText);
router.post('/text-to-speech', textToSpeech);
router.post('/status-assistant', statusAssistant);

export default router;
