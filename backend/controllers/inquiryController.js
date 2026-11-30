const Inquiry = require('../models/Inquiry');
const Property = require('../models/Property');
const notifyUser = require('../utils/notifyUser');

exports.createInquiry = async (req, res, next) => {
  try {
    const { propertyId, message } = req.body;
    if (!propertyId || !message) return res.status(400).json({ message: 'Property and message are required' });
    const property = await Property.findById(propertyId);
    if (!property || property.status !== 'Approved') return res.status(404).json({ message: 'Property not found' });

    const inquiry = await Inquiry.create({
      property: property._id,
      user: req.user.id,
      agent: property.agent,
      message: String(message).trim()
    });
    await notifyUser(req.app.get('io'), {
      user: property.agent,
      title: 'New property inquiry',
      message: `${req.user.name} sent an inquiry about ${property.title}.`,
      type: 'inquiry',
      link: '/dashboard/inquiries'
    });
    return res.status(201).json(inquiry);
  } catch (err) {
    return next(err);
  }
};

exports.getMyInquiries = async (req, res, next) => {
  try {
    const inquiries = await Inquiry.find({ user: req.user.id })
      .populate('property', 'title location price images')
      .populate('agent', 'name email phone')
      .sort({ createdAt: -1 });
    return res.json(inquiries);
  } catch (err) {
    return next(err);
  }
};

exports.getAgentInquiries = async (req, res, next) => {
  try {
    const inquiries = await Inquiry.find({ agent: req.user.id })
      .populate('property', 'title location price images')
      .populate('user', 'name email phone')
      .sort({ createdAt: -1 });
    return res.json(inquiries);
  } catch (err) {
    return next(err);
  }
};

exports.respondToInquiry = async (req, res, next) => {
  try {
    const inquiry = await Inquiry.findById(req.params.id);
    if (!inquiry) return res.status(404).json({ message: 'Inquiry not found' });
    if (req.user.role !== 'admin' && String(inquiry.agent) !== String(req.user.id)) {
      return res.status(403).json({ message: 'You can only respond to inquiries for your listings' });
    }
    if (typeof req.body.response !== 'string') return res.status(400).json({ message: 'Response is required' });
    inquiry.response = req.body.response.trim();
    if (req.body.status && ['New', 'Contacted', 'In Progress', 'Closed'].includes(req.body.status)) inquiry.status = req.body.status;
    await inquiry.save();
    await notifyUser(req.app.get('io'), {
      user: inquiry.user,
      title: 'Your inquiry has a response',
      message: 'The agent has responded to your property inquiry.',
      type: 'response',
      link: '/dashboard/inquiries'
    });
    return res.json(inquiry);
  } catch (err) {
    return next(err);
  }
};
