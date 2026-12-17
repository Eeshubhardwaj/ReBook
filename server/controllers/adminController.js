const User = require('../models/User');
const Book = require('../models/Book');
const Request = require('../models/Request');
const { isString, parsePagination } = require('../utils/validators');

const buildPaginationMeta = ({ page, limit, totalRecords }) => ({
  currentPage: page,
  totalPages: Math.max(1, Math.ceil(totalRecords / limit)),
  totalRecords,
  pageSize: limit,
});

/**
 * GET /api/admin/stats
 */
const getAdminStats = async (req, res, next) => {
  try {
    const [
      totalStudents,
      totalBooks,
      availableBooks,
      totalPurchaseRequests,
      totalExchangeRequests,
      pendingRequests,
      completedBooks,
    ] = await Promise.all([
      User.countDocuments({ role: 'student' }),
      Book.countDocuments({ status: { $ne: 'Removed' } }),
      Book.countDocuments({ status: 'Available' }),
      Request.countDocuments({ requestType: 'Purchase' }),
      Request.countDocuments({ requestType: 'Exchange' }),
      Request.countDocuments({ status: 'Pending' }),
      Book.countDocuments({ status: 'Completed' }),
    ]);

    return res.status(200).json({
      success: true,
      stats: {
        totalStudents,
        totalBooks,
        availableBooks,
        totalPurchaseRequests,
        totalExchangeRequests,
        pendingRequests,
        completedBooks,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/admin/users
 */
const getAllUsers = async (req, res, next) => {
  try {
    const paging = parsePagination(req.query, { defaultLimit: 10, maxLimit: 100 });
    if (!paging.ok) {
      return res.status(400).json({ success: false, message: paging.message });
    }

    const [users, totalRecords] = await Promise.all([
      User.find().sort({ createdAt: -1 }).skip(paging.skip).limit(paging.limit),
      User.countDocuments(),
    ]);

    const userIds = users.map((u) => u._id);
    const listingCounts =
      userIds.length > 0
        ? await Book.aggregate([
            { $match: { ownerId: { $in: userIds }, status: { $ne: 'Removed' } } },
            { $group: { _id: '$ownerId', count: { $sum: 1 } } },
          ])
        : [];

    const countMap = {};
    listingCounts.forEach((item) => {
      if (item._id) countMap[item._id.toString()] = item.count;
    });

    const formatted = users.map((u) => ({
      ...u.toJSON(),
      listingsCount: countMap[u._id.toString()] || 0,
    }));

    return res.status(200).json({
      success: true,
      users: formatted,
      pagination: buildPaginationMeta({
        page: paging.page,
        limit: paging.limit,
        totalRecords,
      }),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/admin/users/:id/status
 */
const toggleUserStatus = async (req, res, next) => {
  try {
    const targetUser = await User.findById(req.params.id);
    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    if (targetUser._id.equals(req.user._id)) {
      return res.status(400).json({
        success: false,
        message: 'Administrators cannot disable their own account.',
      });
    }

    if (req.body?.isActive !== undefined && typeof req.body.isActive !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'isActive must be a boolean value.',
      });
    }

    targetUser.isActive =
      req.body?.isActive !== undefined ? req.body.isActive : !targetUser.isActive;
    await targetUser.save();

    return res.status(200).json({
      success: true,
      message: `User account ${targetUser.isActive ? 'enabled' : 'disabled'} successfully.`,
      user: targetUser.toJSON(),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/admin/books
 */
const getAllBooksAdmin = async (req, res, next) => {
  try {
    const paging = parsePagination(req.query, { defaultLimit: 10, maxLimit: 100 });
    if (!paging.ok) {
      return res.status(400).json({ success: false, message: paging.message });
    }

    const category = isString(req.query.category) ? req.query.category : '';
    const status = isString(req.query.status) ? req.query.status : '';
    const search = isString(req.query.search) ? req.query.search : '';

    const filter = {};
    if (category && category !== 'All') filter.category = category;
    if (status && status !== 'All') filter.status = status;
    if (search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ title: regex }, { author: regex }, { subject: regex }];
    }

    const [books, totalRecords] = await Promise.all([
      Book.find(filter)
        .populate('ownerId', 'name email college studentId isActive')
        .sort({ createdAt: -1 })
        .skip(paging.skip)
        .limit(paging.limit),
      Book.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      books,
      pagination: buildPaginationMeta({
        page: paging.page,
        limit: paging.limit,
        totalRecords,
      }),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/admin/books/:id
 */
const removeBookAdmin = async (req, res, next) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({
        success: false,
        message: 'Book listing not found.',
      });
    }

    book.status = 'Removed';
    await book.save();

    await Request.updateMany(
      { bookId: book._id, status: { $in: ['Pending', 'Accepted'] } },
      { status: 'Rejected' }
    );

    return res.status(200).json({
      success: true,
      message: 'Listing removed by administrator.',
      book,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/admin/requests
 */
const getAllRequestsAdmin = async (req, res, next) => {
  try {
    const paging = parsePagination(req.query, { defaultLimit: 10, maxLimit: 100 });
    if (!paging.ok) {
      return res.status(400).json({ success: false, message: paging.message });
    }

    const requestType = isString(req.query.requestType) ? req.query.requestType : '';
    const status = isString(req.query.status) ? req.query.status : '';

    const filter = {};
    if (requestType && requestType !== 'All') filter.requestType = requestType;
    if (status && status !== 'All') filter.status = status;

    const [requests, totalRecords] = await Promise.all([
      Request.find(filter)
        .populate('bookId', 'title author category price status')
        .populate('requesterId', 'name email college')
        .populate('ownerId', 'name email college')
        .sort({ createdAt: -1 })
        .skip(paging.skip)
        .limit(paging.limit),
      Request.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      requests,
      pagination: buildPaginationMeta({
        page: paging.page,
        limit: paging.limit,
        totalRecords,
      }),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAdminStats,
  getAllUsers,
  toggleUserStatus,
  getAllBooksAdmin,
  removeBookAdmin,
  getAllRequestsAdmin,
};
