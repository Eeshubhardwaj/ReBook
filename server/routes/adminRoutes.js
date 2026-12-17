const express = require('express');
const {
  getAdminStats,
  getAllUsers,
  toggleUserStatus,
  getAllBooksAdmin,
  removeBookAdmin,
  getAllRequestsAdmin,
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect, authorize('admin'));
router.get('/stats', getAdminStats);
router.get('/users', getAllUsers);
router.patch('/users/:id/status', toggleUserStatus);
router.get('/books', getAllBooksAdmin);
router.delete('/books/:id', removeBookAdmin);
router.get('/requests', getAllRequestsAdmin);

module.exports = router;
