const Book = require('../models/Book');
const Request = require('../models/Request');
const User = require('../models/User');
const { validateRequiredString } = require('../utils/validators');

/**
 * GET /api/users/profile
 */
const getProfile = async (req, res) => {
  return res.status(200).json({
    success: true,
    user: req.user,
  });
};

/**
 * PUT /api/users/profile
 */
const updateProfile = async (req, res, next) => {
  try {
    const { name, college, studentId } = req.body || {};

    const nameCheck = validateRequiredString(name, 'Full name');
    if (!nameCheck.ok) return res.status(400).json({ success: false, message: nameCheck.message });

    const collegeCheck = validateRequiredString(college, 'College name');
    if (!collegeCheck.ok) {
      return res.status(400).json({ success: false, message: collegeCheck.message });
    }

    const studentIdCheck = validateRequiredString(studentId, 'Student ID / Roll Number');
    if (!studentIdCheck.ok) {
      return res.status(400).json({ success: false, message: studentIdCheck.message });
    }

    const existing = await User.findOne({
      studentId: studentIdCheck.value,
      _id: { $ne: req.user._id },
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'This Student ID / Roll Number is already in use.',
      });
    }

    const updated = await User.findByIdAndUpdate(
      req.user._id,
      {
        name: nameCheck.value,
        college: collegeCheck.value,
        studentId: studentIdCheck.value,
      },
      { new: true, runValidators: true }
    );

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      user: updated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/users/my-listings
 */
const getMyListings = async (req, res, next) => {
  try {
    const books = await Book.find({
      ownerId: req.user._id,
      status: { $ne: 'Removed' },
    }).sort({ createdAt: -1 });

    if (books.length === 0) {
      return res.status(200).json({
        success: true,
        books: [],
      });
    }

    const bookIds = books.map((b) => b._id);
    const requestCounts = await Request.aggregate([
      { $match: { bookId: { $in: bookIds } } },
      {
        $group: {
          _id: '$bookId',
          total: { $sum: 1 },
          pending: {
            $sum: { $cond: [{ $eq: ['$status', 'Pending'] }, 1, 0] },
          },
          purchase: {
            $sum: { $cond: [{ $eq: ['$requestType', 'Purchase'] }, 1, 0] },
          },
          exchange: {
            $sum: { $cond: [{ $eq: ['$requestType', 'Exchange'] }, 1, 0] },
          },
        },
      },
    ]);

    const countMap = {};
    requestCounts.forEach((item) => {
      countMap[item._id.toString()] = {
        total: item.total,
        pending: item.pending,
        purchase: item.purchase,
        exchange: item.exchange,
      };
    });

    const listings = books.map((book) => ({
      ...book.toObject(),
      requestStats: countMap[book._id.toString()] || {
        total: 0,
        pending: 0,
        purchase: 0,
        exchange: 0,
      },
    }));

    return res.status(200).json({
      success: true,
      books: listings,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProfile,
  updateProfile,
  getMyListings,
};
