import { analyseImage as analyseWithVision } from '../services/visionService.js';
import {
  speechToText as sarvamSTT,
  textToSpeech as sarvamTTS,
} from '../services/sarvamService.js';
import { getStatusResponse } from '../services/statusAssistant.js';

/**
 * @desc    Analyse complaint image with Vision AI
 * @route   POST /api/ai/analyse-image
 * @access  Private
 */
export const analyseImage = async (req, res, next) => {
  try {
    const { image, mimeType } = req.body;

    if (!image) {
      return res.status(400).json({
        success: false,
        message: 'Image base64 data is required',
      });
    }

    const result = await analyseWithVision(image, mimeType || 'image/jpeg');

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Convert speech audio to text via Sarvam AI
 * @route   POST /api/ai/speech-to-text
 * @access  Private
 */
export const speechToText = async (req, res, next) => {
  try {
    const { audio, languageCode, mimeType } = req.body;

    if (!audio) {
      return res.status(400).json({
        success: false,
        message: 'Audio base64 data is required',
      });
    }

    const result = await sarvamSTT(
      audio,
      languageCode || 'unknown',
      mimeType || 'audio/webm'
    );

    res.status(200).json({
      success: !result.error,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Convert text to speech audio via Sarvam AI
 * @route   POST /api/ai/text-to-speech
 * @access  Private
 */
export const textToSpeech = async (req, res, next) => {
  try {
    const { text, languageCode } = req.body;

    if (!text) {
      return res.status(400).json({
        success: false,
        message: 'Text is required',
      });
    }

    const result = await sarvamTTS(text, languageCode || 'hi-IN');

    res.status(200).json({
      success: !result.error,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Answer citizen questions about complaint status from MongoDB
 * @route   POST /api/ai/status-assistant
 * @access  Private
 */
export const statusAssistant = async (req, res, next) => {
  try {
    const { message } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Message is required',
      });
    }

    const result = await getStatusResponse(message.trim(), req.user._id);

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Check whether optional AI API keys are configured
 * @route   GET /api/ai/status
 * @access  Private
 */
export const getAiStatus = (req, res) => {
  res.status(200).json({
    success: true,
    visionConfigured: Boolean(process.env.VISION_API_KEY),
    sarvamConfigured: Boolean(process.env.SARVAM_API_KEY),
  });
};
