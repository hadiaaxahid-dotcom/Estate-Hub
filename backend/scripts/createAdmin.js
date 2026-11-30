require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');

async function createAdmin() {
  try {
    const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
    if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
      throw new Error('Set ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env before running this one-time command.');
    }
    if (ADMIN_PASSWORD.length < 12) {
      throw new Error('ADMIN_PASSWORD must be at least 12 characters.');
    }

    await connectDB();
    if (await User.exists({ role: 'admin' })) {
      throw new Error('An administrator already exists. The one-time bootstrap did not create another account.');
    }

    const email = ADMIN_EMAIL.trim().toLowerCase();
    if (await User.exists({ email })) {
      throw new Error('ADMIN_EMAIL already belongs to an account. Choose another email or use that existing account.');
    }

    const admin = await User.create({
      name: ADMIN_NAME.trim(),
      email,
      password: ADMIN_PASSWORD,
      role: 'admin'
    });
    console.log(`Created the EstateHub administrator account: ${admin.email}`);
    console.log('Remove ADMIN_PASSWORD from backend/.env after confirming you can sign in.');
  } finally {
    await mongoose.disconnect();
  }
}

createAdmin().catch((error) => {
  console.error(error.message || error);
  process.exitCode = 1;
});
