const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');
const {
  createInquiry,
  getMyInquiries,
  getAgentInquiries,
  respondToInquiry
} = require('../controllers/inquiryController');

router.use(protect);
router.post('/', authorize('tenant', 'user'), createInquiry);
router.get('/my', authorize('tenant', 'user'), getMyInquiries);
router.get('/agent', authorize('agent', 'admin'), getAgentInquiries);
router.put('/:id/respond', authorize('agent', 'admin'), respondToInquiry);

module.exports = router;
