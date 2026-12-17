const Book = require('../models/Book');
const Request = require('../models/Request');

/**
 * GET /api/dashboard/stats
 */
const getDashboardStats = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const [
      totalBooksListed,
      activeListings,
      purchaseEnquiriesReceived,
      exchangeRequestsReceived,
      requestsSent,
      myRecentBooks,
      incomingRequests,
      sentRequests,
    ] = await Promise.all([
      Book.countDocuments({ ownerId: userId, status: { $ne: 'Removed' } }),
      Book.countDocuments({ ownerId: userId, status: 'Available' }),
      Request.countDocuments({ ownerId: userId, requestType: 'Purchase' }),
      Request.countDocuments({ ownerId: userId, requestType: 'Exchange' }),
      Request.countDocuments({ requesterId: userId }),
      Book.find({ ownerId: userId, status: { $ne: 'Removed' } })
        .sort({ createdAt: -1 })
        .limit(5),
      Request.find({ ownerId: userId })
        .populate('bookId', 'title price listingType status')
        .populate('requesterId', 'name college email')
        .sort({ createdAt: -1 })
        .limit(5),
      Request.find({ requesterId: userId })
        .populate('bookId', 'title price listingType status')
        .populate('ownerId', 'name college')
        .sort({ createdAt: -1 })
        .limit(5),
    ]);

    const recentActivity = [
      ...incomingRequests.map((r) => ({
        id: `in-${r._id}`,
        type: 'incoming',
        requestType: r.requestType,
        status: r.status,
        title: `${r.requesterId?.name || 'A student'} sent a ${r.requestType.toLowerCase()} request for "${
          r.bookId?.title || 'a book'
        }"`,
        createdAt: r.createdAt,
      })),
      ...sentRequests.map((r) => ({
        id: `out-${r._id}`,
        type: 'sent',
        requestType: r.requestType,
        status: r.status,
        title: `You sent a ${r.requestType.toLowerCase()} request for "${
          r.bookId?.title || 'a book'
        }"`,
        createdAt: r.createdAt,
      })),
      ...myRecentBooks.map((b) => ({
        id: `book-${b._id}`,
        type: 'listing',
        status: b.status,
        title: `Listed "${b.title}" (${b.listingType})`,
        createdAt: b.createdAt,
      })),
    ]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 8);

    return res.status(200).json({
      success: true,
      stats: {
        totalBooksListed,
        activeListings,
        purchaseEnquiriesReceived,
        exchangeRequestsReceived,
        requestsSent,
      },
      myRecentBooks,
      incomingRequests,
      sentRequests,
      recentActivity,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getDashboardStats };
