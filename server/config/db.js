const mongoose = require('mongoose');

async function connectDB() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/cadence_planner';

  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });
    // Drop legacy single-user unique index on settings.key if it exists
    await mongoose.connection
      .collection('settings')
      .dropIndex('key_1')
      .catch(() => {});
    console.log(`MongoDB connected: ${conn.connection.host}`);
    return true;
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
    return false;
  }
}

module.exports = connectDB;
