const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Not authorized, token missing' });
  }

  try {
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id).select('-password');
    if (!req.user) {
      return res.status(401).json({ message: 'User not found' });
    }
    if (!req.user.isActive) {
      return res.status(403).json({ message: 'Account is deactivated' });
    }
    const role = String(req.user.role || '').trim().toLowerCase();
    if (!['admin', 'agent', 'owner', 'tenant', 'user'].includes(role)) {
      return res.status(403).json({ message: 'Account role is missing or invalid' });
    }
    return next();
  } catch (err) {
    return res.status(401).json({ message: 'Not authorized, invalid token' });
  }
};

const optionalProtect = (req, res, next) => {
  if (!req.headers.authorization) return next();
  return protect(req, res, next);
};

const authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(String(req.user.role || '').toLowerCase())) {
    return res.status(403).json({ message: 'Forbidden for your role' });
  }
  return next();
};

module.exports = { protect, optionalProtect, authorize };