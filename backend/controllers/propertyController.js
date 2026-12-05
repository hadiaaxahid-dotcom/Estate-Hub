const { randomBytes } = require('crypto');
const ImageKit = require('@imagekit/nodejs').default;
const Property = require('../models/Property');
const Inquiry = require('../models/Inquiry');
const User = require('../models/User');
const { canManageProperty, getManagedPropertyFilter } = require('../utils/propertyAccess');
const notifyUser = require('../utils/notifyUser');

let imageKitClient;

const getImageKitClient = () => {
  if (!process.env.IMAGEKIT_PRIVATE_KEY) {
    throw new Error('IMAGEKIT_PRIVATE_KEY is not configured');
  }
  if (!imageKitClient) {
    imageKitClient = new ImageKit({ privateKey: process.env.IMAGEKIT_PRIVATE_KEY });
  }
  return imageKitClient;
};

const uploadBuffer = async (file) => {
  const extensions = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
  const fileName = `property-${Date.now()}-${randomBytes(8).toString('hex')}.${extensions[file.mimetype]}`;
  const result = await getImageKitClient().files.upload({
    file: await ImageKit.toFile(file.buffer, fileName),
    fileName,
    folder: '/estatehub/properties'
  });
  return result.url;
};

exports.getProperties = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 12, 1), 50);
    const filter = { status: 'Approved' };

    if (req.query.purpose) filter.purpose = req.query.purpose;
    if (req.query.propertyType) filter.propertyType = req.query.propertyType;
    if (req.query.type) filter.propertyType = req.query.type;
    if (req.query.city) filter.city = req.query.city;
    if (req.query.furnishing) filter.furnishing = req.query.furnishing;
    if (req.query.bedrooms) {
      const bedrooms = parseInt(req.query.bedrooms, 10);
      filter.bedrooms = bedrooms >= 5 ? { $gte: 5 } : bedrooms;
    }
    if (req.query.bathrooms) {
      const bathrooms = parseInt(req.query.bathrooms, 10);
      filter.bathrooms = bathrooms >= 4 ? { $gte: 4 } : bathrooms;
    }
    if (req.query.minPrice || req.query.maxPrice) {
      filter.price = {};
      if (req.query.minPrice) filter.price.$gte = Number(req.query.minPrice);
      if (req.query.maxPrice) filter.price.$lte = Number(req.query.maxPrice);
    }
    if (req.query.minArea || req.query.maxArea) {
      filter.area = {};
      if (req.query.minArea) filter.area.$gte = Number(req.query.minArea);
      if (req.query.maxArea) filter.area.$lte = Number(req.query.maxArea);
    }
    if (req.query.search) {
      const search = String(req.query.search).trim();
      if (search) {
        filter.$or = [
          { title: { $regex: search, $options: 'i' } },
          { location: { $regex: search, $options: 'i' } },
          { address: { $regex: search, $options: 'i' } }
        ];
      }
    }
    if (req.query.location) filter.location = { $regex: String(req.query.location).trim(), $options: 'i' };

    const sortOptions = {
      newest: { createdAt: -1 },
      priceAsc: { price: 1 },
      priceDesc: { price: -1 }
    };
    const sort = sortOptions[req.query.sort] || sortOptions.newest;

    const [properties, total] = await Promise.all([
      Property.find(filter).populate('agent', 'name email phone profileImage').sort(sort).skip((page - 1) * limit).limit(limit),
      Property.countDocuments(filter)
    ]);
    return res.json({ properties, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (err) {
    return next(err);
  }
};

exports.getPropertyById = async (req, res, next) => {
  try {
    const property = await Property.findById(req.params.id)
      .populate('agent', 'name email phone profileImage')
      .populate('owner', 'name email phone');
    if (!property) return res.status(404).json({ message: 'Property not found' });

    if (property.status !== 'Approved' && !canManageProperty(req.user, property)) {
      return res.status(404).json({ message: 'Property not found' });
    }
    return res.json(property);
  } catch (err) {
    return next(err);
  }
};

exports.createProperty = async (req, res, next) => {
  try {
    let images = [];
    if (req.files && req.files.length) {
      images = await Promise.all(req.files.map(uploadBuffer));
    } else if (req.body.images) {
      images = Array.isArray(req.body.images) ? req.body.images : [req.body.images];
    }

    const body = { ...req.body };
    if (typeof body.amenities === 'string') body.amenities = body.amenities.split(',').map((item) => item.trim()).filter(Boolean);
    body.owner = req.user.role === 'owner' ? req.user.id : null;
    body.agent = ['agent', 'admin'].includes(req.user.role) ? req.user.id : null;
    body.status = req.user.role === 'admin' ? 'Approved' : 'Pending';
    body.images = images;
    const property = await Property.create(body);
    if (req.user.role !== 'admin') {
      const administrators = await User.find({ role: 'admin', isActive: true }).select('_id');
      await Promise.all(administrators.map((administrator) => notifyUser(req.app.get('io'), {
        user: administrator._id,
        title: 'New property awaiting review',
        message: `${req.user.name} submitted ${property.title} for review and agent assignment.`,
        type: 'property',
        link: '/dashboard/approvals'
      })));
    }
    return res.status(201).json(property);
  } catch (err) {
    return next(err);
  }
};

exports.updateProperty = async (req, res, next) => {
  try {
    const property = await Property.findById(req.params.id);
    if (!property) return res.status(404).json({ message: 'Property not found' });

    if (!canManageProperty(req.user, property)) {
      return res.status(403).json({ message: 'You can only update listings you own or manage' });
    }
    const resubmittedByOwner = req.user.role === 'owner' && property.status === 'Rejected';
    if (req.files && req.files.length) {
      const uploaded = await Promise.all(req.files.map(uploadBuffer));
      property.images = [...property.images, ...uploaded];
    }
    const allowed = ['title', 'description', 'price', 'purpose', 'propertyType', 'city', 'location', 'address', 'bedrooms', 'bathrooms', 'area', 'areaUnit', 'furnishing', 'amenities'];
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        property[key] = key === 'amenities' && typeof req.body[key] === 'string'
          ? req.body[key].split(',').map((item) => item.trim()).filter(Boolean)
          : req.body[key];
      }
    }
    if (resubmittedByOwner) {
      property.status = 'Pending';
    } else if (req.user.role !== 'admin' && ['Sold', 'Rented'].includes(req.body.status)) {
      property.status = req.body.status;
    }
    await property.save();
    if (resubmittedByOwner) {
      const administrators = await User.find({ role: 'admin', isActive: true }).select('_id');
      await Promise.all(administrators.map((administrator) => notifyUser(req.app.get('io'), {
        user: administrator._id,
        title: 'Property resubmitted for review',
        message: `${req.user.name} updated ${property.title} and resubmitted it for review.`,
        type: 'property',
        link: '/dashboard/approvals'
      })));
    }
    return res.json(property);
  } catch (err) {
    return next(err);
  }
};

exports.deleteProperty = async (req, res, next) => {
  try {
    const property = await Property.findById(req.params.id);
    if (!property) return res.status(404).json({ message: 'Property not found' });
    if (!canManageProperty(req.user, property)) {
      return res.status(403).json({ message: 'You can only delete listings you own or manage' });
    }
    await Promise.all([
      property.deleteOne(),
      Inquiry.deleteMany({ property: property._id })
    ]);
    return res.json({ message: 'Property deleted successfully' });
  } catch (err) {
    return next(err);
  }
};

exports.getMyProperties = async (req, res, next) => {
  try {
    const filter = getManagedPropertyFilter(req.user);
    if (!filter) return res.status(403).json({ message: 'Your role cannot manage property listings' });
    if (req.query.status) filter.status = req.query.status;
    const properties = await Property.find(filter)
      .populate('owner', 'name email phone')
      .populate('agent', 'name email phone profileImage')
      .sort({ createdAt: -1 });
    return res.json(properties);
  } catch (err) {
    return next(err);
  }
};

exports.getMyPropertyById = async (req, res, next) => {
  try {
    const managedFilter = getManagedPropertyFilter(req.user);
    if (!managedFilter) return res.status(403).json({ message: 'Your role cannot manage property listings' });
    const property = await Property.findOne({ _id: req.params.id, ...managedFilter })
      .populate('owner', 'name email phone')
      .populate('agent', 'name email phone profileImage');
    if (!property) return res.status(404).json({ message: 'Property not found' });
    return res.json(property);
  } catch (err) {
    return next(err);
  }
};
