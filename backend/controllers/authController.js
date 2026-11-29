import jwt from 'jsonwebtoken';
import { body } from 'express-validator';
import User from '../models/User.js';
import validate from '../middleware/validate.js';

/**
 * Generate a JWT token for a user.
 * @param {string} userId
 * @returns {string} JWT token
 */
const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN,
  });
};

/**
 * Strip password from user document and return plain object.
 */
const sanitizeUser = (user) => {
  const userObj = user.toObject();
  delete userObj.password;
  return userObj;
};

/**
 * @desc    Register a new citizen
 * @route   POST /api/auth/register
 * @access  Public
 */
export const registerValidation = validate([
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('phone').trim().notEmpty().withMessage('Phone number is required'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters'),
]);

export const register = async (req, res, next) => {
  try {
    const { name, phone, email, password } = req.body;

    // Check if phone already exists
    const existingUser = await User.findOne({ phone });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Phone number already registered',
      });
    }

    const userData = {
      name,
      phone,
      password,
      role: 'citizen',
    };
    if (email && email.trim()) {
      userData.email = email.trim();
    }

    const user = await User.create(userData);

    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      token,
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Login user
 * @route   POST /api/auth/login
 * @access  Public
 */
export const loginValidation = validate([
  body('phone').trim().notEmpty().withMessage('Phone number is required'),
  body('password').notEmpty().withMessage('Password is required'),
]);

export const login = async (req, res, next) => {
  try {
    const { phone, password } = req.body;

    // Find user and explicitly select password field
    const user = await User.findOne({ phone }).select('+password');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials',
      });
    }

    const isMatch = await user.comparePassword(password);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials',
      });
    }

    const token = generateToken(user._id);

    res.status(200).json({
      success: true,
      token,
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get current authenticated user
 * @route   GET /api/auth/me
 * @access  Private
 */
export const getMe = async (req, res, next) => {
  try {
    let query = User.findById(req.user._id);

    // If user is staff, populate corporation and department names
    if (req.user.role === 'staff') {
      query = query
        .populate('corporationId', 'name')
        .populate('departmentId', 'name');
    }

    const user = await query;

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    next(error);
  }
};
