const mongoose = require('mongoose');

const BOOK_CATEGORIES = [
  'Computer Science',
  'Programming',
  'Mathematics',
  'Database Management',
  'Operating Systems',
  'Engineering',
  'Literature',
  'Competitive Exams',
  'Other',
];

const BOOK_CONDITIONS = ['New', 'Like New', 'Good', 'Fair'];
const LISTING_TYPES = ['Sell', 'Exchange', 'Both'];
const BOOK_STATUSES = ['Available', 'Reserved', 'Completed', 'Removed'];

const bookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Book title is required'],
      trim: true,
      maxlength: [200, 'Book title cannot exceed 200 characters'],
    },
    author: {
      type: String,
      required: [true, 'Author name is required'],
      trim: true,
      maxlength: [150, 'Author name cannot exceed 150 characters'],
    },
    subject: {
      type: String,
      required: [true, 'Subject is required'],
      trim: true,
      maxlength: [120, 'Subject cannot exceed 120 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: {
        values: BOOK_CATEGORIES,
        message: 'Please select a valid category',
      },
    },
    semester: {
      type: String,
      trim: true,
      default: 'General',
      maxlength: [40, 'Semester value is too long'],
    },
    condition: {
      type: String,
      required: [true, 'Book condition is required'],
      enum: {
        values: BOOK_CONDITIONS,
        message: 'Condition must be New, Like New, Good, or Fair',
      },
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1500, 'Description cannot exceed 1500 characters'],
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price cannot be negative'],
    },
    listingType: {
      type: String,
      required: [true, 'Listing type is required'],
      enum: {
        values: LISTING_TYPES,
        message: 'Listing type must be Sell, Exchange, or Both',
      },
    },
    exchangePreference: {
      type: String,
      trim: true,
      default: '',
      maxlength: [300, 'Exchange preference cannot exceed 300 characters'],
    },
    imageUrl: {
      type: String,
      default: '',
    },
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: BOOK_STATUSES,
      default: 'Available',
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

bookSchema.index({ title: 1 });
bookSchema.index({ category: 1 });
bookSchema.index({ ownerId: 1 });
bookSchema.index({ status: 1, createdAt: -1 });
bookSchema.index({ status: 1, category: 1, price: 1 });

bookSchema.statics.CATEGORIES = BOOK_CATEGORIES;
bookSchema.statics.CONDITIONS = BOOK_CONDITIONS;
bookSchema.statics.LISTING_TYPES = LISTING_TYPES;
bookSchema.statics.STATUSES = BOOK_STATUSES;

module.exports = mongoose.model('Book', bookSchema);
