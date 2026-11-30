require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');

const patientFilter = { role: /^patient$/i };

async function deleteLegacyPatients() {
  try {
    await connectDB();
    const matched = await User.collection.countDocuments(patientFilter);
    console.log(`Database "${mongoose.connection.name}": ${matched} patient account(s) matched.`);

    if (!process.argv.includes('--confirm')) {
      console.log('Dry run only. Re-run with --confirm to delete these patient account records.');
      return;
    }

    if (matched === 0) {
      console.log('No patient accounts to delete.');
      return;
    }

    const result = await User.collection.deleteMany(patientFilter);
    console.log(`Deleted ${result.deletedCount} patient account record(s).`);
    console.log('Related clinic appointments and other collections were not changed.');
  } finally {
    await mongoose.disconnect();
  }
}

deleteLegacyPatients().catch((error) => {
  console.error(error.message || error);
  process.exitCode = 1;
});
