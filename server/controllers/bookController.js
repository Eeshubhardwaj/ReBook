const fs = require('fs');
const path = require('path');
const Book = require('../models/Book');
const Request = require('../models/Request');
const User = require('../models/User');
const { isString, validateRequiredString, validateOptionalString } = require('../utils/validators');

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const removeUploadedBookImage = (imageUrl) => {
  if (!imageUrl || !imageUrl.startsWith('/uploads/books/')) return;
  const filePath = path.join(__dirname, '..', imageUrl.replace(/^\//, ''));
  fs.unlink(filePath, () => {});
};

const cleanupReqFile = (req) => {
  if (req.file) {
    removeUploadedBookImage(`/uploads/books/${req.file.filename}`);
  }
};

/**
 * GET /api/books
 * Supports search, category, minPrice, maxPrice, condition, semester, listingType, availableFor, sort, page, limit
 * Excludes books belonging to disabled (isActive: false) users.
 */
const getBooks = async (req, res, next) => {
  try {
    const search = isString(req.query.search) ? req.query.search : '';
    const category = isString(req.query.category) ? req.query.category : '';
    const condition = isString(req.query.condition) ? req.query.condition : '';
    const semester = isString(req.query.semester) ? req.query.semester : '';
    const listingType = isString(req.query.listingType) ? req.query.listingType : '';
    const availableFor = isString(req.query.availableFor) ? req.query.availableFor : '';
    const sort = isString(req.query.sort) ? req.query.sort : 'newest';
    const { minPrice, maxPrice, page = 1, limit = 9 } = req.query;

    const inactiveUserIds = await User.find({ isActive: false }).distinct('_id');
    const filter = { status: 'Available' };

    if (inactiveUserIds.length > 0) {
      filter.ownerId = { $nin: inactiveUserIds };
    }

    if (search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [
        { title: regex },
        { author: regex },
        { subject: regex },
        { category: regex },
      ];
    }

    if (category && category !== 'All') {
      filter.category = category;
    }

    if (condition && condition !== 'All') {
      filter.condition = condition;
    }

    if (semester && semester !== 'All') {
      filter.semester = semester;
    }

    if (availableFor === 'exchange') {
      filter.listingType = { $in: ['Exchange', 'Both'] };
    } else if (availableFor === 'sell') {
      filter.listingType = { $in: ['Sell', 'Both'] };
    } else if (listingType && listingType !== 'All') {
      filter.listingType = listingType;
    }

    if (minPrice !== undefined && minPrice !== '' && (isString(minPrice) || typeof minPrice === 'number')) {
      const min = Number(minPrice);
      if (!Number.isNaN(min) && min >= 0) {
        filter.price = { ...filter.price, $gte: min };
      }
    }

    if (maxPrice !== undefined && maxPrice !== '' && (isString(maxPrice) || typeof maxPrice === 'number')) {
      const max = Number(maxPrice);
      if (!Number.isNaN(max) && max >= 0) {
        filter.price = { ...filter.price, $lte: max };
      }
    }

    let sortOption = { createdAt: -1 };
    if (sort === 'price_asc') sortOption = { price: 1, createdAt: -1 };
    if (sort === 'price_desc') sortOption = { price: -1, createdAt: -1 };

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 9));
    const skip = (pageNum - 1) * limitNum;

    const [books, total] = await Promise.all([
      Book.find(filter)
        .populate('ownerId', 'name college')
        .sort(sortOption)
        .skip(skip)
        .limit(limitNum),
      Book.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      books,
      total,
      page: pageNum,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/books/:id
 * Rejects Removed listings and listings owned by disabled users.
 */
const getBookById = async (req, res, next) => {
  try {
    const book = await Book.findById(req.params.id).populate('ownerId', 'name college isActive');

    if (!book || book.status === 'Removed' || !book.ownerId || !book.ownerId.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Book listing not found.',
      });
    }

    const bookObj = book.toObject();
    if (bookObj.ownerId) {
      delete bookObj.ownerId.isActive;
    }

    return res.status(200).json({
      success: true,
      book: bookObj,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/books
 */
const createBook = async (req, res, next) => {
  try {
    const {
      title,
      author,
      subject,
      category,
      semester,
      condition,
      description,
      price,
      listingType,
      exchangePreference,
    } = req.body || {};

    const titleCheck = validateRequiredString(title, 'Book title');
    if (!titleCheck.ok) {
      cleanupReqFile(req);
      return res.status(400).json({ success: false, message: titleCheck.message });
    }

    const authorCheck = validateRequiredString(author, 'Author name');
    if (!authorCheck.ok) {
      cleanupReqFile(req);
      return res.status(400).json({ success: false, message: authorCheck.message });
    }

    const subjectCheck = validateRequiredString(subject, 'Subject');
    if (!subjectCheck.ok) {
      cleanupReqFile(req);
      return res.status(400).json({ success: false, message: subjectCheck.message });
    }

    const categoryCheck = validateRequiredString(category, 'Category');
    if (!categoryCheck.ok) {
      cleanupReqFile(req);
      return res.status(400).json({ success: false, message: categoryCheck.message });
    }

    const conditionCheck = validateRequiredString(condition, 'Book condition');
    if (!conditionCheck.ok) {
      cleanupReqFile(req);
      return res.status(400).json({ success: false, message: conditionCheck.message });
    }

    const listingTypeCheck = validateRequiredString(listingType, 'Listing type');
    if (!listingTypeCheck.ok) {
      cleanupReqFile(req);
      return res.status(400).json({ success: false, message: listingTypeCheck.message });
    }

    if (!Book.LISTING_TYPES.includes(listingTypeCheck.value)) {
      cleanupReqFile(req);
      return res.status(400).json({
        success: false,
        message: 'Listing type must be Sell, Exchange, or Both.',
      });
    }

    const semesterCheck = validateOptionalString(semester, 'Semester', 'General');
    if (!semesterCheck.ok) {
      cleanupReqFile(req);
      return res.status(400).json({ success: false, message: semesterCheck.message });
    }

    const descriptionCheck = validateOptionalString(description, 'Description', '');
    if (!descriptionCheck.ok) {
      cleanupReqFile(req);
      return res.status(400).json({ success: false, message: descriptionCheck.message });
    }

    const exchangePrefCheck = validateOptionalString(exchangePreference, 'Exchange preference', '');
    if (!exchangePrefCheck.ok) {
      cleanupReqFile(req);
      return res.status(400).json({ success: false, message: exchangePrefCheck.message });
    }

    if (price !== undefined && !isString(price) && typeof price !== 'number') {
      cleanupReqFile(req);
      return res.status(400).json({
        success: false,
        message: 'Price must be a valid non-negative number.',
      });
    }

    const hasPriceInput = price !== undefined && String(price).trim() !== '';
    if (listingTypeCheck.value !== 'Exchange' && !hasPriceInput) {
      cleanupReqFile(req);
      return res.status(400).json({
        success: false,
        message: 'Please provide a selling price for this listing.',
      });
    }

    const numericPrice = !hasPriceInput ? 0 : Number(price);
    if (!Number.isFinite(numericPrice) || numericPrice < 0) {
      cleanupReqFile(req);
      return res.status(400).json({
        success: false,
        message: 'Price must be a valid non-negative number.',
      });
    }

    if (
      (listingTypeCheck.value === 'Exchange' || listingTypeCheck.value === 'Both') &&
      !exchangePrefCheck.value
    ) {
      cleanupReqFile(req);
      return res.status(400).json({
        success: false,
        message: 'Please provide an exchange preference when listing a book for exchange.',
      });
    }

    const imageUrl = req.file ? `/uploads/books/${req.file.filename}` : '';

    const book = await Book.create({
      title: titleCheck.value,
      author: authorCheck.value,
      subject: subjectCheck.value,
      category: categoryCheck.value,
      semester: semesterCheck.value || 'General',
      condition: conditionCheck.value,
      description: descriptionCheck.value,
      price: numericPrice,
      listingType: listingTypeCheck.value,
      exchangePreference: exchangePrefCheck.value,
      imageUrl,
      ownerId: req.user._id,
      status: 'Available',
    });

    const populated = await book.populate('ownerId', 'name college');

    return res.status(201).json({
      success: true,
      message: 'Book listed successfully!',
      book: populated,
    });
  } catch (error) {
    cleanupReqFile(req);
    next(error);
  }
};

/**
 * PUT /api/books/:id
 */
const updateBook = async (req, res, next) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book || book.status === 'Removed') {
      cleanupReqFile(req);
      return res.status(404).json({
        success: false,
        message: 'Book listing not found.',
      });
    }

    if (!book.ownerId.equals(req.user._id)) {
      cleanupReqFile(req);
      return res.status(403).json({
        success: false,
        message: 'You are only allowed to edit your own listings.',
      });
    }

    const {
      title,
      author,
      subject,
      category,
      semester,
      condition,
      description,
      price,
      listingType,
      exchangePreference,
      status,
    } = req.body || {};

    const previousListingType = book.listingType;
    const previousStatus = book.status;

    if (title !== undefined) {
      const check = validateRequiredString(title, 'Book title');
      if (!check.ok) {
        cleanupReqFile(req);
        return res.status(400).json({ success: false, message: check.message });
      }
      book.title = check.value;
    }

    if (author !== undefined) {
      const check = validateRequiredString(author, 'Author name');
      if (!check.ok) {
        cleanupReqFile(req);
        return res.status(400).json({ success: false, message: check.message });
      }
      book.author = check.value;
    }

    if (subject !== undefined) {
      const check = validateRequiredString(subject, 'Subject');
      if (!check.ok) {
        cleanupReqFile(req);
        return res.status(400).json({ success: false, message: check.message });
      }
      book.subject = check.value;
    }

    if (category !== undefined) {
      const check = validateRequiredString(category, 'Category');
      if (!check.ok) {
        cleanupReqFile(req);
        return res.status(400).json({ success: false, message: check.message });
      }
      if (!Book.CATEGORIES.includes(check.value)) {
        cleanupReqFile(req);
        return res.status(400).json({ success: false, message: 'Please select a valid category.' });
      }
      book.category = check.value;
    }

    if (semester !== undefined) {
      const check = validateOptionalString(semester, 'Semester', 'General');
      if (!check.ok) {
        cleanupReqFile(req);
        return res.status(400).json({ success: false, message: check.message });
      }
      book.semester = check.value || 'General';
    }

    if (condition !== undefined) {
      const check = validateRequiredString(condition, 'Book condition');
      if (!check.ok) {
        cleanupReqFile(req);
        return res.status(400).json({ success: false, message: check.message });
      }
      if (!Book.CONDITIONS.includes(check.value)) {
        cleanupReqFile(req);
        return res.status(400).json({
          success: false,
          message: 'Condition must be New, Like New, Good, or Fair.',
        });
      }
      book.condition = check.value;
    }

    if (description !== undefined) {
      const check = validateOptionalString(description, 'Description', '');
      if (!check.ok) {
        cleanupReqFile(req);
        return res.status(400).json({ success: false, message: check.message });
      }
      book.description = check.value;
    }

    if (listingType !== undefined) {
      const check = validateRequiredString(listingType, 'Listing type');
      if (!check.ok) {
        cleanupReqFile(req);
        return res.status(400).json({ success: false, message: check.message });
      }
      if (!Book.LISTING_TYPES.includes(check.value)) {
        cleanupReqFile(req);
        return res.status(400).json({
          success: false,
          message: 'Listing type must be Sell, Exchange, or Both.',
        });
      }
      book.listingType = check.value;
    }

    if (exchangePreference !== undefined) {
      const check = validateOptionalString(exchangePreference, 'Exchange preference', '');
      if (!check.ok) {
        cleanupReqFile(req);
        return res.status(400).json({ success: false, message: check.message });
      }
      book.exchangePreference = check.value;
    }

    const priceProvided = price !== undefined && String(price).trim() !== '';
    if (price !== undefined) {
      if (!isString(price) && typeof price !== 'number') {
        cleanupReqFile(req);
        return res.status(400).json({
          success: false,
          message: 'Price must be a valid non-negative number.',
        });
      }
      if (!priceProvided && book.listingType !== 'Exchange') {
        cleanupReqFile(req);
        return res.status(400).json({
          success: false,
          message: 'Please provide a valid selling price.',
        });
      }
      if (priceProvided) {
        const numericPrice = Number(price);
        if (!Number.isFinite(numericPrice) || numericPrice < 0) {
          cleanupReqFile(req);
          return res.status(400).json({
            success: false,
            message: 'Price must be a valid non-negative number.',
          });
        }
        book.price = numericPrice;
      } else {
        book.price = 0;
      }
    }

    // When changing from Exchange to Sell, require a valid positive price
    if (previousListingType === 'Exchange' && book.listingType === 'Sell') {
      if (!Number.isFinite(book.price) || book.price <= 0) {
        cleanupReqFile(req);
        return res.status(400).json({
          success: false,
          message: 'Please provide a valid positive price when changing a listing from Exchange to Sell.',
        });
      }
    }

    if (
      (book.listingType === 'Exchange' || book.listingType === 'Both') &&
      !book.exchangePreference
    ) {
      cleanupReqFile(req);
      return res.status(400).json({
        success: false,
        message: 'Please provide an exchange preference when listing a book for exchange.',
      });
    }

    if (status !== undefined) {
      const statusCheck = validateRequiredString(status, 'Listing status');
      if (!statusCheck.ok) {
        cleanupReqFile(req);
        return res.status(400).json({ success: false, message: statusCheck.message });
      }
      const allowedOwnerStatuses = ['Available', 'Reserved', 'Completed'];
      if (!allowedOwnerStatuses.includes(statusCheck.value)) {
        cleanupReqFile(req);
        return res.status(400).json({
          success: false,
          message: 'Listing status must be Available, Reserved, or Completed.',
        });
      }
      if (previousStatus === 'Completed' && statusCheck.value !== 'Completed') {
        cleanupReqFile(req);
        return res.status(409).json({
          success: false,
          message: 'Completed book listings cannot be reopened or moved back to Available/Reserved.',
        });
      }
      book.status = statusCheck.value;
    }

    // Check conflicts with existing Accepted or Pending requests
    const activeRequests = await Request.find({
      bookId: book._id,
      status: { $in: ['Pending', 'Accepted'] },
    }).select('requestType status');

    const hasAccepted = activeRequests.some((r) => r.status === 'Accepted');
    if (hasAccepted && book.status === 'Available') {
      cleanupReqFile(req);
      return res.status(409).json({
        success: false,
        message: 'Cannot change book status to Available while an accepted request is active.',
      });
    }

    if (book.listingType !== previousListingType) {
      const incompatiblePurchase =
        book.listingType === 'Exchange' &&
        activeRequests.some((r) => r.requestType === 'Purchase');
      const incompatibleExchange =
        book.listingType === 'Sell' &&
        activeRequests.some((r) => r.requestType === 'Exchange');

      if (incompatiblePurchase || incompatibleExchange) {
        cleanupReqFile(req);
        return res.status(409).json({
          success: false,
          message: 'Cannot change listing type while conflicting pending or accepted requests exist.',
        });
      }
    }

    if (req.file) {
      const oldImageUrl = book.imageUrl;
      book.imageUrl = `/uploads/books/${req.file.filename}`;
      removeUploadedBookImage(oldImageUrl);
    }

    await book.save();
    const updated = await book.populate('ownerId', 'name college');

    return res.status(200).json({
      success: true,
      message: 'Book listing updated successfully.',
      book: updated,
    });
  } catch (error) {
    cleanupReqFile(req);
    next(error);
  }
};

/**
 * DELETE /api/books/:id
 */
const deleteBook = async (req, res, next) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({
        success: false,
        message: 'Book listing not found.',
      });
    }

    if (!book.ownerId.equals(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'You are only allowed to delete your own listings.',
      });
    }

    await Request.deleteMany({ bookId: book._id });
    const oldImageUrl = book.imageUrl;
    await book.deleteOne();
    removeUploadedBookImage(oldImageUrl);

    return res.status(200).json({
      success: true,
      message: 'Book listing deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getBooks,
  getBookById,
  createBook,
  updateBook,
  deleteBook,
};
