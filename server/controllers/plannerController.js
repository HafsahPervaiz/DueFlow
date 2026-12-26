const Task = require('../models/Task');
const { getOrCreateSettings } = require('./settingsController');
const {
  analyzeConflictsAndPlan,
  findTasksForDuration,
} = require('../utils/plannerEngine');
const { buildSampleTasks } = require('../utils/sampleData');

async function getPlannerOverview(req, res, next) {
  try {
    const horizonDays = Math.min(35, Math.max(7, Number(req.query.days) || 21));
    const userId = req.session.userId;
    const [tasks, settings] = await Promise.all([
      Task.find({ userId }).sort({ deadline: 1 }),
      getOrCreateSettings(userId),
    ]);

    const plan = analyzeConflictsAndPlan(tasks, settings, new Date(), horizonDays);
    res.json({ success: true, data: plan });
  } catch (error) {
    next(error);
  }
}

async function getAvailableTimeMatches(req, res, next) {
  try {
    const minutes = Number(req.query.minutes);
    if (!Number.isInteger(minutes) || minutes < 5 || minutes > 1440) {
      return res.status(400).json({
        success: false,
        message: 'Available duration must be a whole number between 5 and 1440 minutes.',
      });
    }

    const tasks = await Task.find({
      userId: req.session.userId,
      status: { $ne: 'Completed' },
    });
    const result = findTasksForDuration(tasks, minutes, new Date());
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

async function loadSampleData(req, res, next) {
  try {
    const userId = req.session.userId;
    const existingCount = await Task.countDocuments({ userId });
    const replace = Boolean(req.body?.replace);

    if (existingCount > 0 && !replace) {
      return res.status(409).json({
        success: false,
        message:
          'Tasks already exist. Pass replace: true if you want to replace them with sample demonstration tasks.',
      });
    }

    if (replace) {
      await Task.deleteMany({ userId });
    }

    const sampleTasks = buildSampleTasks(new Date()).map((t) => ({
      ...t,
      userId,
    }));
    const inserted = await Task.insertMany(sampleTasks);

    res.status(201).json({
      success: true,
      message: `Loaded ${inserted.length} sample demonstration tasks.`,
      data: inserted,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getPlannerOverview,
  getAvailableTimeMatches,
  loadSampleData,
};
