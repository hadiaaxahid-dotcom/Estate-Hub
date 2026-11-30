const Review = require('../models/Review');

exports.createReview = async (req, res, next) => {
  try {
    const { agent, rating, comment } = req.body;
    if (!agent || !rating || !comment) return res.status(400).json({ message: 'Agent, rating and comment are required' });
    const review = await Review.findOneAndUpdate(
      { user: req.user.id, agent },
      { rating, comment: String(comment).trim() },
      { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }
    );
    return res.status(201).json(review);
  } catch (err) {
    return next(err);
  }
};

exports.getAgentReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find({ agent: req.params.agentId })
      .populate('user', 'name profileImage')
      .sort({ createdAt: -1 });
    return res.json(reviews);
  } catch (err) {
    return next(err);
  }
};
