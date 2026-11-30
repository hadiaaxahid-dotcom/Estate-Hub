const Favorite = require('../models/Favorite');
const Property = require('../models/Property');

exports.getFavorites = async (req, res, next) => {
  try {
    const favorites = await Favorite.find({ user: req.user.id })
      .populate('property')
      .sort({ createdAt: -1 });
    return res.json(favorites);
  } catch (err) {
    return next(err);
  }
};

exports.addFavorite = async (req, res, next) => {
  try {
    const property = await Property.findOne({ _id: req.params.propertyId, status: 'Approved' });
    if (!property) return res.status(404).json({ message: 'Property not found' });
    const favorite = await Favorite.findOneAndUpdate(
      { user: req.user.id, property: req.params.propertyId },
      { user: req.user.id, property: req.params.propertyId },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    return res.status(201).json(favorite);
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: 'Property is already in favourites' });
    return next(err);
  }
};

exports.removeFavorite = async (req, res, next) => {
  try {
    await Favorite.findOneAndDelete({ user: req.user.id, property: req.params.propertyId });
    return res.json({ message: 'Favourite removed' });
  } catch (err) {
    return next(err);
  }
};
