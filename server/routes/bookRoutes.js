const express = require('express');
const {
  getBooks,
  getBookById,
  createBook,
  updateBook,
  deleteBook,
} = require('../controllers/bookController');
const { protect } = require('../middleware/authMiddleware');
const { uploadBookImage } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.get('/', getBooks);
router.get('/:id', getBookById);
router.post('/', protect, uploadBookImage.single('image'), createBook);
router.put('/:id', protect, uploadBookImage.single('image'), updateBook);
router.delete('/:id', protect, deleteBook);

module.exports = router;
