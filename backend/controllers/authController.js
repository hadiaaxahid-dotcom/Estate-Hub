const jwt = require('jsonwebtoken');
const User = require('../models/User');

const createToken = (user) => jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });

const publicUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  phone: user.phone,
  profileImage: user.profileImage,
  isActive: user.isActive
});

exports.register = async (req, res, next) => {
  try {
    const { name, email, password, phone, role: requestedRole } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email and password are required' });
    }
    const role = String(requestedRole || 'tenant').trim().toLowerCase();
    if (!['tenant', 'owner', 'user', 'agent'].includes(role)) {
      return res.status(400).json({ message: 'Account type must be tenant, owner, or agent' });
    }
    const minimumPasswordLength = role === 'agent' ? 8 : 6;
    if (String(password).length < minimumPasswordLength) {
      return res.status(400).json({
        message: role === 'agent'
          ? 'Agent password must be at least 8 characters'
          : 'Password must be at least 6 characters'
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    if (await User.exists({ email: normalizedEmail })) {
      return res.status(409).json({ message: 'Email already registered' });
    }

    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password,
      role,
      phone: phone ? String(phone).trim() : ''
    });
    return res.status(201).json({ ...publicUser(user), token: createToken(user) });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: 'Email already registered' });
    return next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'Email and password are required' });

    const user = await User.findOne({ email: String(email).trim().toLowerCase() }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    if (!user.isActive) return res.status(403).json({ message: 'Account is deactivated' });
    return res.json({ ...publicUser(user), token: createToken(user) });
  } catch (err) {
    return next(err);
  }
};

exports.getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    return res.json(publicUser(user));
  } catch (err) {
    return next(err);
  }
};

exports.updateProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('+password');
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (typeof req.body.name === 'string') user.name = req.body.name.trim();
    if (typeof req.body.phone === 'string') user.phone = req.body.phone.trim();
    if (typeof req.body.profileImage === 'string') user.profileImage = req.body.profileImage;
    if (req.body.password) {
      if (String(req.body.password).length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' });
      user.password = req.body.password;
    }
    await user.save();
    return res.json(publicUser(user));
  } catch (err) {
    return next(err);
  }
};

exports.forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: 'Email is required' });

    const user = await User.findOne({ email: String(email).trim().toLowerCase() });
    const response = { message: 'If an account exists for this email, password reset instructions are available.' };
    if (!user) return res.json(response);

    const resetToken = jwt.sign({ id: user._id, purpose: 'password-reset' }, process.env.JWT_SECRET, { expiresIn: '15m' });
    if (process.env.NODE_ENV !== 'production') response.resetToken = resetToken;
    return res.json(response);
  } catch (err) {
    return next(err);
  }
};

exports.resetPassword = async (req, res, next) => {
  try {
    const { token, password } = req.body;
    if (!token || !password) return res.status(400).json({ message: 'Reset token and new password are required' });
    if (String(password).length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' });

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (_err) {
      return res.status(400).json({ message: 'Reset token is invalid or expired' });
    }
    if (decoded.purpose !== 'password-reset') return res.status(400).json({ message: 'Invalid reset token' });

    const user = await User.findById(decoded.id).select('+password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    user.password = password;
    await user.save();
    return res.json({ message: 'Password reset successfully' });
  } catch (err) {
    return next(err);
  }
};
