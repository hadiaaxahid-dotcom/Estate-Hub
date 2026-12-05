const mongoose = require('mongoose');

const propertySchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    purpose: { type: String, enum: ['Buy', 'Rent'], required: true },
    propertyType: { type: String, enum: ['House', 'Apartment', 'Plot', 'Commercial'], required: true },
    city: { type: String, enum: ['Karachi', 'Lahore', 'Islamabad', 'Other'], required: true },
    location: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    bedrooms: { type: Number, min: 0, default: 0 },
    bathrooms: { type: Number, min: 0, default: 0 },
    area: { type: Number, required: true, min: 0 },
    areaUnit: { type: String, enum: ['sq ft', 'sq yd', 'Marla', 'Kanal'], default: 'sq ft' },
    furnishing: { type: String, enum: ['Furnished', 'Unfurnished'], required: true },
    amenities: [{ type: String, trim: true }],
    images: [{ type: String, trim: true }],
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    agent: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    status: { type: String, enum: ['Pending', 'Approved', 'Rejected', 'Sold', 'Rented'], default: 'Pending', index: true }
  },
  { timestamps: true }
);

propertySchema.index({ title: 'text', location: 'text', address: 'text' });
propertySchema.index({ city: 1, purpose: 1, propertyType: 1, price: 1, status: 1 });

module.exports = mongoose.model('Property', propertySchema);
