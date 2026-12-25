require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Task = require('../models/Task');
const { getOrCreateSettings } = require('../controllers/settingsController');
const { buildSampleTasks } = require('./sampleData');

async function runSeed() {
  const connected = await connectDB();
  if (!connected) {
    console.error('Cannot seed database: MongoDB connection failed.');
    process.exit(1);
  }

  const replace = process.argv.includes('--replace');
  const existing = await Task.countDocuments();

  if (existing > 0 && !replace) {
    console.log(
      `Database already has ${existing} tasks. Run with --replace to overwrite with sample data.`
    );
    await mongoose.disconnect();
    process.exit(0);
  }

  if (replace) {
    await Task.deleteMany({});
  }

  await getOrCreateSettings();
  const sampleTasks = buildSampleTasks(new Date());
  const inserted = await Task.insertMany(sampleTasks);

  console.log(`Inserted ${inserted.length} sample tasks.`);
  await mongoose.disconnect();
}

runSeed().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
