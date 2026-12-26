const mongoose = require('mongoose');

async function connectDB({ dropLegacyIndex = true } = {}) {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/cadence_planner';

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });
    // Drop legacy single-user unique index on settings.key if it exists
    if (dropLegacyIndex) {
      await mongoose.connection
        .collection('settings')
        .dropIndex('key_1')
        .catch(() => {});
    }
    console.log(`MongoDB connected: ${conn.connection.host}`);
    return true;
  } catch (error) {
    console.error('MongoDB connection failed. Check the database configuration and availability.');
    return false;
  }
}

module.exports = connectDB;
