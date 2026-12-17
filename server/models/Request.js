const mongoose = require('mongoose');

const REQUEST_TYPES = ['Purchase', 'Exchange'];
const REQUEST_STATUSES = ['Pending', 'Accepted', 'Rejected', 'Cancelled', 'Completed'];

const requestSchema = new mongoose.Schema(
  {
    bookId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Book',
      required: [true, 'Book reference is required'],
    },
    requesterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Requester reference is required'],
    },
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Owner reference is required'],
    },
    requestType: {
      type: String,
      required: [true, 'Request type is required'],
      enum: {
        values: REQUEST_TYPES,
        message: 'Request type must be Purchase or Exchange',
      },
    },
    offeredBookTitle: {
      type: String,
      trim: true,
      default: '',
      maxlength: [200, 'Offered book title cannot exceed 200 characters'],
    },
    offeredBookDescription: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1000, 'Offered book description cannot exceed 1000 characters'],
    },
    contactInfo: {
      type: String,
      trim: true,
      default: '',
      maxlength: [200, 'Contact info cannot exceed 200 characters'],
    },
    message: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1000, 'Message cannot exceed 1000 characters'],
    },
    status: {
      type: String,
      enum: REQUEST_STATUSES,
      default: 'Pending',
    },
  },
  {
    timestamps: true,
  }
);

requestSchema.index({ status: 1 });
requestSchema.index({ ownerId: 1, createdAt: -1 });
requestSchema.index({ requesterId: 1, createdAt: -1 });
requestSchema.index({ bookId: 1, requesterId: 1, requestType: 1, status: 1 });

requestSchema.statics.TYPES = REQUEST_TYPES;
requestSchema.statics.STATUSES = REQUEST_STATUSES;

module.exports = mongoose.model('Request', requestSchema);
