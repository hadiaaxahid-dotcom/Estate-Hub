const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { createReview, getAgentReviews } = require('../controllers/reviewController');

router.get('/agent/:agentId', getAgentReviews);
router.post('/', protect, createReview);

module.exports = router;
