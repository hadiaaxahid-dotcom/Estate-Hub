const mongoose = require('mongoose');
const User = require('../models/User');
const Property = require('../models/Property');
const Inquiry = require('../models/Inquiry');
const notifyUser = require('../utils/notifyUser');

exports.getDashboard = async (_req, res, next) => {
  try {
    const [
      tenants,
      owners,
      agents,
      properties,
      approvedProperties,
      pendingProperties,
      rejectedProperties,
      inquiries
    ] = await Promise.all([
      User.countDocuments({ role: { $in: ['tenant', 'user'] } }),
      User.countDocuments({ role: 'owner' }),
      User.countDocuments({ role: 'agent' }),
      Property.countDocuments(),
      Property.countDocuments({ status: 'Approved' }),
      Property.countDocuments({ status: 'Pending' }),
      Property.countDocuments({ status: 'Rejected' }),
      Inquiry.countDocuments()
    ]);
    return res.json({
      totalTenants: tenants,
      totalOwners: owners,
      totalAgents: agents,
      totalProperties: properties,
      approvedProperties,
      pendingProperties,
      rejectedProperties,
      totalInquiries: inquiries
    });
  } catch (err) {
    return next(err);
  }
};

exports.getUsers = async (req, res, next) => {
  try {
    const role = req.query.role;
    const roleFilters = {
      tenant: { role: { $in: ['tenant', 'user'] } },
      user: { role: 'user' },
      owner: { role: 'owner' },
      agent: { role: 'agent' },
      admin: { role: 'admin' }
    };
    const filter = roleFilters[role] || {};
    if (req.query.search) {
      const search = String(req.query.search).trim();
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }
    const users = await User.find(filter).select('-password').sort({ createdAt: -1 });
    return res.json(users);
  } catch (err) {
    return next(err);
  }
};

exports.createAgent = async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email and password are required' });
    }
    if (String(password).length < 8) {
      return res.status(400).json({ message: 'Agent password must be at least 8 characters' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    if (await User.exists({ email: normalizedEmail })) {
      return res.status(409).json({ message: 'Email already registered. Use a different email or sign in to the existing account.' });
    }

    const agent = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password,
      phone: phone ? String(phone).trim() : '',
      role: 'agent'
    });
    return res.status(201).json({
      _id: agent._id,
      name: agent.name,
      email: agent.email,
      phone: agent.phone,
      role: agent.role,
      isActive: agent.isActive,
      createdAt: agent.createdAt
    });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: 'Email already registered' });
    return next(err);
  }
};

exports.updateUserStatus = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.role === 'admin') return res.status(403).json({ message: 'Administrator accounts cannot be deactivated here' });
    if (typeof req.body.isActive !== 'boolean') return res.status(400).json({ message: 'isActive must be a boolean' });
    user.isActive = req.body.isActive;
    await user.save();
    return res.json(user);
  } catch (err) {
    return next(err);
  }
};

exports.deleteUser = async (req, res, next) => {
  try {
    if (String(req.params.id) === String(req.user.id)) return res.status(400).json({ message: 'You cannot delete your own admin account' });
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (user.role === 'admin') return res.status(403).json({ message: 'Administrator accounts cannot be deleted here' });
    await user.deleteOne();
    return res.json({ message: 'User deleted successfully' });
  } catch (err) {
    return next(err);
  }
};

exports.getProperties = async (_req, res, next) => {
  try {
    const properties = await Property.find()
      .populate('agent', 'name email phone')
      .populate('owner', 'name email phone')
      .sort({ createdAt: -1 });
    return res.json(properties);
  } catch (err) {
    return next(err);
  }
};

exports.assignPropertyAgent = async (req, res, next) => {
  try {
    if (typeof req.body.agentId !== 'string' || !mongoose.isValidObjectId(req.body.agentId)) {
      return res.status(400).json({ message: 'A valid agent ID is required' });
    }
    const property = await Property.findById(req.params.id);
    if (!property) return res.status(404).json({ message: 'Property not found' });

    const agent = await User.findOne({
      _id: req.body.agentId,
      role: 'agent',
      isActive: true
    });
    if (!agent) return res.status(400).json({ message: 'Choose an active agent account' });

    const alreadyAssigned = String(property.agent || '') === String(agent._id);
    property.agent = agent._id;
    await property.save();

    if (!alreadyAssigned) {
      await notifyUser(req.app.get('io'), {
        user: agent._id,
        title: 'A property was assigned to you',
        message: `${property.title} is now in your listing workspace.`,
        type: 'property',
        link: '/dashboard/properties'
      });
      if (property.owner) {
        await notifyUser(req.app.get('io'), {
          user: property.owner,
          title: 'An agent has been assigned',
          message: `${agent.name} will manage ${property.title}.`,
          type: 'property',
          link: '/dashboard/properties'
        });
      }
    }

    const updated = await Property.findById(property._id)
      .populate('agent', 'name email phone')
      .populate('owner', 'name email phone');
    return res.json(updated);
  } catch (err) {
    return next(err);
  }
};

exports.approveProperty = async (req, res, next) => {
  try {
    const property = await Property.findById(req.params.id);
    if (!property) return res.status(404).json({ message: 'Property not found' });
    if (!property.agent) return res.status(409).json({ message: 'Assign an agent before approving this listing' });
    const agent = await User.findOne({ _id: property.agent, role: 'agent', isActive: true });
    if (!agent) return res.status(409).json({ message: 'Assign an active agent before approving this listing' });
    property.status = 'Approved';
    await property.save();
    await notifyUser(req.app.get('io'), {
      user: property.agent,
      title: 'Listing approved',
      message: `${property.title} is now visible on EstateHub.`,
      type: 'property',
      link: '/dashboard/properties'
    });
    if (property.owner) {
      await notifyUser(req.app.get('io'), {
        user: property.owner,
        title: 'Your property is now listed',
        message: `${property.title} has been approved and is visible to tenants.`,
        type: 'property',
        link: '/dashboard/properties'
      });
    }
    return res.json(property);
  } catch (err) {
    return next(err);
  }
};

exports.rejectProperty = async (req, res, next) => {
  try {
    const property = await Property.findById(req.params.id);
    if (!property) return res.status(404).json({ message: 'Property not found' });
    property.status = 'Rejected';
    await property.save();
    if (property.agent) {
      await notifyUser(req.app.get('io'), {
        user: property.agent,
        title: 'Listing needs attention',
        message: `${property.title} was not approved. Review the listing in your dashboard.`,
        type: 'property',
        link: '/dashboard/properties'
      });
    }
    if (property.owner) {
      await notifyUser(req.app.get('io'), {
        user: property.owner,
        title: 'Your listing needs attention',
        message: `${property.title} was not approved. Update it from your property workspace.`,
        type: 'property',
        link: '/dashboard/properties'
      });
    }
    return res.json(property);
  } catch (err) {
    return next(err);
  }
};

exports.deleteProperty = async (req, res, next) => {
  try {
    const property = await Property.findByIdAndDelete(req.params.id);
    if (!property) return res.status(404).json({ message: 'Property not found' });
    await Inquiry.deleteMany({ property: property._id });
    return res.json({ message: 'Property deleted successfully' });
  } catch (err) {
    return next(err);
  }
};

exports.getInquiries = async (_req, res, next) => {
  try {
    const inquiries = await Inquiry.find()
      .populate('property', 'title location')
      .populate('user', 'name email')
      .populate('agent', 'name email')
      .sort({ createdAt: -1 });
    return res.json(inquiries);
  } catch (err) {
    return next(err);
  }
};
