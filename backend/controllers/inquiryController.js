const Inquiry = require('../models/Inquiry');
const Property = require('../models/Property');
const { parseFutureVisitDate } = require('../utils/visitRequest');
const notifyUser = require('../utils/notifyUser');

exports.createInquiry = async (req, res, next) => {
  try {
    const { propertyId, message } = req.body;
    const type = req.body.type || 'Message';
    if (!propertyId) return res.status(400).json({ message: 'Property is required' });
    if (!['Message', 'Visit'].includes(type)) {
      return res.status(400).json({ message: 'Request type must be Message or Visit' });
    }

    const requestedVisitAt = type === 'Visit'
      ? parseFutureVisitDate(req.body.requestedVisitAt)
      : null;
    if (type === 'Visit' && !requestedVisitAt) {
      return res.status(400).json({ message: 'Choose a valid future date and time for the visit' });
    }
    const trimmedMessage = typeof message === 'string' ? message.trim() : '';
    if (type === 'Message' && !trimmedMessage) {
      return res.status(400).json({ message: 'A message is required' });
    }

    const property = await Property.findById(propertyId);
    if (!property || property.status !== 'Approved') return res.status(404).json({ message: 'Property not found' });
    if (!property.agent) return res.status(409).json({ message: 'This property does not have an assigned agent yet' });
    if (property.owner && String(property.owner) === String(req.user.id)) {
      return res.status(403).json({ message: 'You cannot request a visit to your own property' });
    }

    const inquiry = await Inquiry.create({
      property: property._id,
      user: req.user.id,
      agent: property.agent,
      type,
      requestedVisitAt,
      visitStatus: type === 'Visit' ? 'Requested' : null,
      message: trimmedMessage || `Visit requested for ${requestedVisitAt.toLocaleString()}.`
    });
    await notifyUser(req.app.get('io'), {
      user: property.agent,
      title: type === 'Visit' ? 'New property visit request' : 'New property inquiry',
      message: type === 'Visit'
        ? `${req.user.name} requested a visit for ${requestedVisitAt.toLocaleString()}.`
        : `${req.user.name} sent an inquiry about ${property.title}.`,
      type: 'inquiry',
      link: '/dashboard/inquiries'
    });
    await inquiry.populate([
      { path: 'property', select: 'title location price images' },
      { path: 'agent', select: 'name email phone' }
    ]);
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
    const response = typeof req.body.response === 'string' ? req.body.response.trim() : '';
    const visitStatus = req.body.visitStatus;
    const allowedVisitStatuses = ['Confirmed', 'Declined'];
    const allowedStatuses = ['New', 'Contacted', 'In Progress', 'Closed'];

    if (visitStatus !== undefined && (inquiry.type !== 'Visit' || !allowedVisitStatuses.includes(visitStatus))) {
      return res.status(400).json({ message: 'Visit status must be Confirmed or Declined for a visit request' });
    }
    if (visitStatus !== undefined && inquiry.visitStatus !== 'Requested') {
      return res.status(409).json({ message: 'This visit request has already been decided' });
    }
    if (!response && visitStatus === undefined) {
      return res.status(400).json({ message: 'A response or visit decision is required' });
    }
    if (req.body.status !== undefined && !allowedStatuses.includes(req.body.status)) {
      return res.status(400).json({ message: 'Inquiry status is invalid' });
    }

    if (visitStatus !== undefined) {
      inquiry.visitStatus = visitStatus;
      inquiry.status = visitStatus === 'Confirmed' ? 'Contacted' : 'Closed';
    }
    if (response) {
      inquiry.response = response;
    } else if (visitStatus === 'Confirmed') {
      inquiry.response = 'Your visit request has been confirmed.';
    } else if (visitStatus === 'Declined') {
      inquiry.response = 'This visit time is unavailable. Please contact the agent to arrange another time.';
    }
    if (req.body.status !== undefined) inquiry.status = req.body.status;
    await inquiry.save();
    await notifyUser(req.app.get('io'), {
      user: inquiry.user,
      title: inquiry.type === 'Visit' ? 'Your visit request has an update' : 'Your inquiry has a response',
      message: inquiry.type === 'Visit'
        ? `Your visit request was ${String(inquiry.visitStatus || 'updated').toLowerCase()}.`
        : 'The agent has responded to your property inquiry.',
      type: 'response',
      link: '/dashboard/inquiries'
    });
    await inquiry.populate([
      { path: 'property', select: 'title location price images' },
      { path: 'user', select: 'name email phone' },
      { path: 'agent', select: 'name email phone' }
    ]);
    return res.json(inquiry);
  } catch (err) {
    return next(err);
  }
};
