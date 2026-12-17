const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { isString, validateRequiredString } = require('../utils/validators');

const generateToken = (user) =>
  jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );

/**
 * POST /api/auth/register
 */
const register = async (req, res, next) => {
  try {
    const { name, college, email, studentId, password, confirmPassword } = req.body || {};

    const nameCheck = validateRequiredString(name, 'Full name');
    if (!nameCheck.ok) return res.status(400).json({ success: false, message: nameCheck.message });

    const collegeCheck = validateRequiredString(college, 'College name');
    if (!collegeCheck.ok) {
      return res.status(400).json({ success: false, message: collegeCheck.message });
    }

    const emailCheck = validateRequiredString(email, 'Email address');
    if (!emailCheck.ok) return res.status(400).json({ success: false, message: emailCheck.message });

    const studentIdCheck = validateRequiredString(studentId, 'Student ID / Roll Number');
    if (!studentIdCheck.ok) {
      return res.status(400).json({ success: false, message: studentIdCheck.message });
    }

    if (!isString(password) || !password) {
      return res.status(400).json({
        success: false,
        message: 'Password must be a valid text string.',
      });
    }

    if (confirmPassword !== undefined && !isString(confirmPassword)) {
      return res.status(400).json({
        success: false,
        message: 'Confirm password must be a valid text string.',
      });
    }

    const emailRegex = /^\S+@\S+\.\S+$/;
    if (!emailRegex.test(emailCheck.value)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.',
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.',
      });
    }

    if (confirmPassword !== undefined && password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Passwords do not match.',
      });
    }

    const normalizedEmail = emailCheck.value.toLowerCase();
    const normalizedStudentId = studentIdCheck.value;

    const existingEmail = await User.findOne({ email: normalizedEmail });
    if (existingEmail) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email address is already registered.',
      });
    }

    const existingStudentId = await User.findOne({ studentId: normalizedStudentId });
    if (existingStudentId) {
      return res.status(409).json({
        success: false,
        message: 'This Student ID / Roll Number is already registered.',
      });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const user = await User.create({
      name: nameCheck.value,
      college: collegeCheck.value,
      email: normalizedEmail,
      studentId: normalizedStudentId,
      passwordHash,
      role: 'student', // Always assign normal student role by default
    });

    const token = generateToken(user);

    return res.status(201).json({
      success: true,
      message: 'Registration successful! Welcome to ReBook.',
      token,
      user: user.toJSON(),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/auth/login
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body || {};

    const emailCheck = validateRequiredString(email, 'Email address');
    if (!emailCheck.ok) {
      return res.status(400).json({
        success: false,
        message: emailCheck.message,
      });
    }

    if (!isString(password) || !password) {
      return res.status(400).json({
        success: false,
        message: 'Password is required and must be a valid text string.',
      });
    }

    const user = await User.findOne({ email: emailCheck.value.toLowerCase() }).select(
      '+passwordHash'
    );
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'This account has been disabled. Please contact the administrator.',
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const token = generateToken(user);

    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      token,
      user: user.toJSON(),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/auth/me
 */
const getMe = async (req, res) => {
  return res.status(200).json({
    success: true,
    user: req.user,
  });
};

module.exports = { register, login, getMe };
