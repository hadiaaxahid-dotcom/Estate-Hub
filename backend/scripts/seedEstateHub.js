require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Property = require('../models/Property');

const demoProperties = (agentId) => [
  {
    title: 'SAMPLE LISTING — Family home in DHA Phase 6',
    description: 'Demo content for layout testing only. This is not a real property offer.',
    price: 85000000,
    purpose: 'Buy',
    propertyType: 'House',
    city: 'Karachi',
    location: 'DHA Phase 6',
    address: 'DHA Phase 6, Karachi',
    bedrooms: 5,
    bathrooms: 5,
    area: 2400,
    areaUnit: 'sq ft',
    furnishing: 'Unfurnished',
    amenities: ['Parking', 'Security', 'Garden'],
    images: ['https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=85'],
    agent: agentId,
    status: 'Approved'
  },
  {
    title: 'SAMPLE LISTING — Bright apartment in Clifton',
    description: 'Demo content for layout testing only. This is not a real property offer.',
    price: 280000,
    purpose: 'Rent',
    propertyType: 'Apartment',
    city: 'Karachi',
    location: 'Clifton',
    address: 'Clifton Block 5, Karachi',
    bedrooms: 3,
    bathrooms: 3,
    area: 1800,
    areaUnit: 'sq ft',
    furnishing: 'Unfurnished',
    amenities: ['Parking', 'Power Backup', 'Lift'],
    images: ['https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=85'],
    agent: agentId,
    status: 'Approved'
  },
  {
    title: 'SAMPLE LISTING — Residential plot near Lahore',
    description: 'Demo content for layout testing only. This is not a real property offer.',
    price: 17500000,
    purpose: 'Buy',
    propertyType: 'Plot',
    city: 'Lahore',
    location: 'Bahria Town',
    address: 'Bahria Town, Lahore',
    bedrooms: 0,
    bathrooms: 0,
    area: 250,
    areaUnit: 'sq yd',
    furnishing: 'Unfurnished',
    amenities: ['Gated Community', 'Road Access', 'Utilities'],
    images: ['https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=85'],
    agent: agentId,
    status: 'Approved'
  },
  {
    title: 'SAMPLE LISTING — Street-facing commercial space',
    description: 'Demo content for layout testing only. This is not a real property offer.',
    price: 45000000,
    purpose: 'Buy',
    propertyType: 'Commercial',
    city: 'Islamabad',
    location: 'G-11',
    address: 'G-11 Markaz, Islamabad',
    bedrooms: 0,
    bathrooms: 1,
    area: 1100,
    areaUnit: 'sq ft',
    furnishing: 'Unfurnished',
    amenities: ['Street Access', 'Parking', 'Security'],
    images: ['https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1200&q=85'],
    agent: agentId,
    status: 'Approved'
  }
];

async function seedProperties() {
  try {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Sample listings cannot be seeded in production.');
    }
    await connectDB();
    const publisher = await User.findOne({ role: 'agent', isActive: true }).select('_id')
      || await User.findOne({ role: 'admin', isActive: true }).select('_id');
    if (!publisher) throw new Error('Create the administrator account before seeding sample listings.');

    const existingCount = await Property.countDocuments();
    if (existingCount > 0) {
      throw new Error(`Found ${existingCount} existing listing(s). No sample listings were added to avoid mixing with your data.`);
    }

    const inserted = await Property.insertMany(demoProperties(publisher._id));
    console.log(`Added ${inserted.length} clearly labelled sample listings.`);
  } finally {
    await mongoose.disconnect();
  }
}

seedProperties().catch((error) => {
  console.error(error.message || error);
  process.exitCode = 1;
});
