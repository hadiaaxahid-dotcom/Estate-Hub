const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');
const {
  getDashboard,
  getUsers,
  createAgent,
  updateUserStatus,
  deleteUser,
  getProperties,
  assignPropertyAgent,
  approveProperty,
  rejectProperty,
  deleteProperty,
  getInquiries
} = require('../controllers/adminController');

router.use(protect, authorize('admin'));
router.get('/dashboard', getDashboard);
router.get('/users', getUsers);
router.get('/agents', (req, res, next) => { req.query.role = 'agent'; getUsers(req, res, next); });
router.post('/agents', createAgent);
router.put('/users/:id/status', updateUserStatus);
router.delete('/users/:id', deleteUser);
router.get('/properties', getProperties);
router.put('/properties/:id/assign-agent', assignPropertyAgent);
router.put('/properties/:id/approve', approveProperty);
router.put('/properties/:id/reject', rejectProperty);
router.delete('/properties/:id', deleteProperty);
router.get('/inquiries', getInquiries);

module.exports = router;
