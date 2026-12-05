const express = require('express');
const router = express.Router();
const {
  getProperties,
  getPropertyById,
  createProperty,
  updateProperty,
  deleteProperty,
  getMyProperties,
  getMyPropertyById
} = require('../controllers/propertyController');
const { protect, optionalProtect, authorize } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

router.get('/', getProperties);
router.get('/mine', protect, authorize('owner', 'agent', 'admin'), getMyProperties);
router.get('/mine/:id', protect, authorize('owner', 'agent', 'admin'), getMyPropertyById);
router.get('/:id', optionalProtect, getPropertyById);
router.post('/', protect, authorize('owner', 'agent', 'admin'), upload.array('images', 10), createProperty);
router.put('/:id', protect, authorize('owner', 'agent', 'admin'), upload.array('images', 10), updateProperty);
router.delete('/:id', protect, authorize('owner', 'agent', 'admin'), deleteProperty);

module.exports = router;
