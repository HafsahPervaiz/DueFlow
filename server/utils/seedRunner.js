const { parseArgs } = require('node:util');
const mongoose = require('mongoose');
const User = require('../models/User');
const connectDB = require('../config/db');
const Task = require('../models/Task');
const { getOrCreateSettings } = require('../controllers/settingsController');
const { buildSampleTasks } = require('./sampleData');

class SeedError extends Error {}

function validateTarget(id) {
  if (typeof id !== 'string' || !/^[a-f\d]{24}$/i.test(id)) {
    throw new SeedError('Provide --userId followed by an existing user ID.');
  }
}

async function seedUser(id, replace = false) {
  validateTarget(id);
  const user = await User.findById(id, '_id firstName');
  if (!user) throw new SeedError('User not found.');
  const userId = user._id;
  const existing = await Task.countDocuments({ userId });
  if (existing && replace !== true) {
    throw new SeedError('This user already has tasks. Use --replace only for a disposable account.');
  }
  await getOrCreateSettings(userId, user.firstName);
  const samples = buildSampleTasks(new Date()).map(task => ({ ...task, userId }));
  if (replace === true) await Task.deleteMany({ userId });
  return Task.insertMany(samples);
}

async function runSeed() {
  const { values } = parseArgs({
    options: { userId: { type: 'string' }, replace: { type: 'boolean' } },
  });
  validateTarget(values.userId);
  require('dotenv').config();
  const connected = await connectDB({ dropLegacyIndex: false });
  if (!connected) throw new SeedError('Cannot seed without a database connection.');
  try {
    const inserted = await seedUser(values.userId, values.replace);
    console.log(`Inserted ${inserted.length} sample tasks.`);
  } finally {
    await mongoose.disconnect();
  }
}

if (require.main === module) {
  runSeed().catch(err => {
    console.error(err instanceof SeedError ? err.message : 'Seed failed. Check the arguments and database.');
    process.exitCode = 1;
  });
}

module.exports = { seedUser };
