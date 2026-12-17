const express = require('express');
const {
  createRequest,
  getIncomingRequests,
  getSentRequests,
  updateRequestStatus,
  deleteRequest,
} = require('../controllers/requestController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);
router.post('/', createRequest);
router.get('/incoming', getIncomingRequests);
router.get('/sent', getSentRequests);
router.patch('/:id/status', updateRequestStatus);
router.delete('/:id', deleteRequest);

module.exports = router;
