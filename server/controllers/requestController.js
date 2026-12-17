const Book = require('../models/Book');
const Request = require('../models/Request');
const User = require('../models/User');
const { validateRequiredString, validateOptionalString } = require('../utils/validators');

/**
 * POST /api/requests
 */
const createRequest = async (req, res, next) => {
  try {
    if (!req.user || !req.user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account is disabled and cannot create requests.',
      });
    }

    const {
      bookId,
      requestType,
      offeredBookTitle = '',
      offeredBookDescription = '',
      contactInfo = '',
      message = '',
    } = req.body || {};

    const bookIdCheck = validateRequiredString(bookId, 'Book ID');
    if (!bookIdCheck.ok) {
      return res.status(400).json({ success: false, message: bookIdCheck.message });
    }

    const requestTypeCheck = validateRequiredString(requestType, 'Request type');
    if (!requestTypeCheck.ok) {
      return res.status(400).json({ success: false, message: requestTypeCheck.message });
    }

    if (!['Purchase', 'Exchange'].includes(requestTypeCheck.value)) {
      return res.status(400).json({
        success: false,
        message: 'Request type must be Purchase or Exchange.',
      });
    }

    const offeredTitleCheck = validateOptionalString(offeredBookTitle, 'Offered book title', '');
    if (!offeredTitleCheck.ok) {
      return res.status(400).json({ success: false, message: offeredTitleCheck.message });
    }

    const offeredDescCheck = validateOptionalString(
      offeredBookDescription,
      'Offered book description',
      ''
    );
    if (!offeredDescCheck.ok) {
      return res.status(400).json({ success: false, message: offeredDescCheck.message });
    }

    const contactCheck = validateOptionalString(contactInfo, 'Contact details', '');
    if (!contactCheck.ok) {
      return res.status(400).json({ success: false, message: contactCheck.message });
    }

    const messageCheck = validateOptionalString(message, 'Message', '');
    if (!messageCheck.ok) {
      return res.status(400).json({ success: false, message: messageCheck.message });
    }

    const book = await Book.findById(bookIdCheck.value);
    if (!book || book.status === 'Removed') {
      return res.status(404).json({
        success: false,
        message: 'Book listing not found.',
      });
    }

    const owner = await User.findById(book.ownerId).select('isActive');
    if (!owner) {
      return res.status(404).json({
        success: false,
        message: 'Book owner account not found.',
      });
    }

    if (!owner.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Requests cannot be sent because the book owner account is currently disabled.',
      });
    }

    if (book.status !== 'Available') {
      return res.status(400).json({
        success: false,
        message: `This book is currently ${book.status.toLowerCase()} and cannot accept new requests.`,
      });
    }

    if (book.ownerId.equals(req.user._id)) {
      return res.status(400).json({
        success: false,
        message: 'You cannot send a request for your own book listing.',
      });
    }

    if (requestTypeCheck.value === 'Purchase' && book.listingType === 'Exchange') {
      return res.status(400).json({
        success: false,
        message: 'This book is listed for exchange only.',
      });
    }

    if (requestTypeCheck.value === 'Exchange' && book.listingType === 'Sell') {
      return res.status(400).json({
        success: false,
        message: 'This book is listed for sale only.',
      });
    }

    if (requestTypeCheck.value === 'Exchange' && !offeredTitleCheck.value) {
      return res.status(400).json({
        success: false,
        message: 'Please enter the title of the book you are offering in exchange.',
      });
    }

    if (
      requestTypeCheck.value === 'Purchase' &&
      !messageCheck.value &&
      !contactCheck.value
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please include a short message or contact details for your purchase enquiry.',
      });
    }

    const duplicate = await Request.findOne({
      bookId: book._id,
      requesterId: req.user._id,
      requestType: requestTypeCheck.value,
      status: { $in: ['Pending', 'Accepted'] },
    });

    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: `You already have an active ${requestTypeCheck.value.toLowerCase()} request for this book.`,
      });
    }

    const newRequest = await Request.create({
      bookId: book._id,
      requesterId: req.user._id,
      ownerId: book.ownerId,
      requestType: requestTypeCheck.value,
      offeredBookTitle: requestTypeCheck.value === 'Exchange' ? offeredTitleCheck.value : '',
      offeredBookDescription: requestTypeCheck.value === 'Exchange' ? offeredDescCheck.value : '',
      contactInfo: contactCheck.value || req.user.email,
      message: messageCheck.value,
      status: 'Pending',
    });

    const populated = await Request.findById(newRequest._id)
      .populate('bookId', 'title author price imageUrl listingType status')
      .populate('ownerId', 'name college');

    return res.status(201).json({
      success: true,
      message:
        requestTypeCheck.value === 'Exchange'
          ? 'Exchange request sent successfully!'
          : 'Purchase enquiry sent successfully!',
      request: populated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/requests/incoming
 */
const getIncomingRequests = async (req, res, next) => {
  try {
    const requests = await Request.find({ ownerId: req.user._id })
      .populate('bookId', 'title author price imageUrl listingType status')
      .populate('requesterId', 'name email college studentId')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      requests,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/requests/sent
 */
const getSentRequests = async (req, res, next) => {
  try {
    const requests = await Request.find({ requesterId: req.user._id })
      .populate('bookId', 'title author price imageUrl listingType status')
      .populate('ownerId', 'name college email')
      .sort({ createdAt: -1 });

    // Protect owner's email until request is Accepted or Completed
    const sanitized = requests.map((item) => {
      const obj = item.toObject();
      if (obj.ownerId && !['Accepted', 'Completed'].includes(obj.status)) {
        delete obj.ownerId.email;
      }
      return obj;
    });

    return res.status(200).json({
      success: true,
      requests: sanitized,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/requests/:id/status
 * Uses conditional atomic findOneAndUpdate operations with compensation rollback
 * so concurrent requests remain safe on standalone MongoDB (where replica-set
 * multi-document transactions are unavailable).
 */
const updateRequestStatus = async (req, res, next) => {
  try {
    const statusCheck = validateRequiredString(req.body?.status, 'Status');
    if (!statusCheck.ok) {
      return res.status(400).json({ success: false, message: statusCheck.message });
    }

    const status = statusCheck.value;
    const validTargets = ['Accepted', 'Rejected', 'Cancelled', 'Completed'];

    if (!validTargets.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status update requested.',
      });
    }

    const requestDoc = await Request.findById(req.params.id);
    if (!requestDoc) {
      return res.status(404).json({
        success: false,
        message: 'Request not found.',
      });
    }

    const isOwner = requestDoc.ownerId.equals(req.user._id);
    const isRequester = requestDoc.requesterId.equals(req.user._id);
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isRequester && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to update this request.',
      });
    }

    if (status === 'Accepted') {
      if (!isOwner && !isAdmin) {
        return res.status(403).json({
          success: false,
          message: 'Only the book owner or an administrator can accept requests.',
        });
      }

      if (requestDoc.status !== 'Pending') {
        return res.status(409).json({
          success: false,
          message: `Cannot accept a request with status ${requestDoc.status}.`,
        });
      }

      // 1. Atomically reserve the book only if it is currently Available
      const reservedBook = await Book.findOneAndUpdate(
        { _id: requestDoc.bookId, status: 'Available' },
        { $set: { status: 'Reserved' } },
        { new: true }
      );

      if (!reservedBook) {
        const currentBook = await Book.findById(requestDoc.bookId).select('status');
        if (!currentBook || currentBook.status === 'Removed') {
          await Request.updateMany(
            { bookId: requestDoc.bookId, status: { $in: ['Pending', 'Accepted'] } },
            { $set: { status: 'Rejected' } }
          );
          return res.status(409).json({
            success: false,
            message: 'This book was removed and can no longer accept requests.',
          });
        }
        return res.status(409).json({
          success: false,
          message: 'This book is already reserved or completed for another request.',
        });
      }

      // 2. Atomically transition this request from Pending -> Accepted
      const acceptedReq = await Request.findOneAndUpdate(
        { _id: requestDoc._id, status: 'Pending' },
        { $set: { status: 'Accepted' } },
        { new: true }
      );

      if (!acceptedReq) {
        // Compensate if the same request was concurrently modified
        await Book.findOneAndUpdate(
          { _id: requestDoc.bookId, status: 'Reserved' },
          { $set: { status: 'Available' } }
        );
        return res.status(409).json({
          success: false,
          message: 'This request has already been processed.',
        });
      }
    } else if (status === 'Rejected') {
      if (!isOwner && !isAdmin) {
        return res.status(403).json({
          success: false,
          message: 'Only the book owner or an administrator can reject requests.',
        });
      }

      const rejectedReq = await Request.findOneAndUpdate(
        { _id: requestDoc._id, status: 'Pending' },
        { $set: { status: 'Rejected' } },
        { new: true }
      );

      if (!rejectedReq) {
        return res.status(409).json({
          success: false,
          message: `Cannot reject a request that is already ${requestDoc.status}.`,
        });
      }
    } else if (status === 'Cancelled') {
      if (!isRequester && !isAdmin) {
        return res.status(403).json({
          success: false,
          message: 'Only the requester can cancel this request.',
        });
      }

      const cancelledReq = await Request.findOneAndUpdate(
        { _id: requestDoc._id, status: { $in: ['Pending', 'Accepted'] } },
        { $set: { status: 'Cancelled' } },
        { new: true }
      );

      if (!cancelledReq) {
        return res.status(409).json({
          success: false,
          message: `Cannot cancel a request that is already ${requestDoc.status}.`,
        });
      }

      // Only release Reserved -> Available; never touch Removed or Completed books
      if (requestDoc.status === 'Accepted') {
        await Book.findOneAndUpdate(
          { _id: requestDoc.bookId, status: 'Reserved' },
          { $set: { status: 'Available' } }
        );
      }
    } else if (status === 'Completed') {
      // Atomically mark Reserved book as Completed (never resurrect Removed books)
      if (requestDoc.status !== 'Accepted') {
        return res.status(409).json({
          success: false,
          message: 'Only an accepted request can be confirmed as completed.',
        });
      }

      const completedBook = await Book.findOneAndUpdate(
        { _id: requestDoc.bookId, status: 'Reserved' },
        { $set: { status: 'Completed' } },
        { new: true }
      );

      if (!completedBook) {
        const currentBook = await Book.findById(requestDoc.bookId).select('status');
        if (!currentBook || currentBook.status === 'Removed') {
          await Request.updateMany(
            { bookId: requestDoc.bookId, status: { $in: ['Pending', 'Accepted'] } },
            { $set: { status: 'Rejected' } }
          );
          return res.status(409).json({
            success: false,
            message: 'This book was removed by an administrator and cannot be completed.',
          });
        }
        return res.status(409).json({
          success: false,
          message: `Cannot complete request because the book is currently ${currentBook.status}.`,
        });
      }

      const completedReq = await Request.findOneAndUpdate(
        { _id: requestDoc._id, status: 'Accepted' },
        { $set: { status: 'Completed' } },
        { new: true }
      );

      if (!completedReq) {
        await Book.findOneAndUpdate(
          { _id: requestDoc.bookId, status: 'Completed' },
          { $set: { status: 'Reserved' } }
        );
        return res.status(409).json({
          success: false,
          message: 'This request has already been finalized.',
        });
      }

      // Reject all competing Pending requests on the same completed book
      await Request.updateMany(
        {
          bookId: requestDoc.bookId,
          _id: { $ne: requestDoc._id },
          status: 'Pending',
        },
        { $set: { status: 'Rejected' } }
      );
    }

    const updated = await Request.findById(requestDoc._id)
      .populate('bookId', 'title author price imageUrl listingType status')
      .populate('requesterId', 'name email college studentId')
      .populate('ownerId', 'name college email');

    return res.status(200).json({
      success: true,
      message: `Request marked as ${status}.`,
      request: updated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/requests/:id
 * Permits deletion only when status is Pending to preserve historical records.
 */
const deleteRequest = async (req, res, next) => {
  try {
    const requestDoc = await Request.findById(req.params.id);
    if (!requestDoc) {
      return res.status(404).json({
        success: false,
        message: 'Request not found.',
      });
    }

    if (!requestDoc.requesterId.equals(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'You can only delete your own pending requests.',
      });
    }

    if (requestDoc.status !== 'Pending') {
      return res.status(409).json({
        success: false,
        message:
          requestDoc.status === 'Accepted'
            ? 'Accepted requests cannot be deleted. Cancel the request instead to preserve history.'
            : `${requestDoc.status} requests cannot be deleted to preserve historical records.`,
      });
    }

    const deleted = await Request.findOneAndDelete({
      _id: requestDoc._id,
      status: 'Pending',
    });

    if (!deleted) {
      return res.status(409).json({
        success: false,
        message: 'Request status changed before deletion could complete.',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Pending request deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createRequest,
  getIncomingRequests,
  getSentRequests,
  updateRequestStatus,
  deleteRequest,
};
