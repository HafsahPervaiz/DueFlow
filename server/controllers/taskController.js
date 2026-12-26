const Task = require('../models/Task');
const { isValidObjectId, validateTaskPayload } = require('../utils/validation');

const PRIORITY_RANK = { High: 1, Medium: 2, Low: 3 };

async function getTasks(req, res, next) {
  try {
    const { status, category, priority, deadlineType, search, sortBy } = req.query;
    const filter = { userId: req.session.userId };

    if (status && status !== 'All') filter.status = status;
    if (category && category !== 'All') filter.category = category;
    if (priority && priority !== 'All') filter.priority = priority;
    if (deadlineType && deadlineType !== 'All') filter.deadlineType = deadlineType;

    if (search && search.trim() !== '') {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ title: regex }, { description: regex }];
    }

    let tasks = await Task.find(filter).sort({ deadline: 1, createdAt: -1 });

    if (sortBy === 'priority') {
      tasks = tasks.sort((a, b) => {
        const rankDiff = (PRIORITY_RANK[a.priority] || 2) - (PRIORITY_RANK[b.priority] || 2);
        if (rankDiff !== 0) return rankDiff;
        return new Date(a.deadline) - new Date(b.deadline);
      });
    }

    res.json({ success: true, data: tasks });
  } catch (error) {
    next(error);
  }
}

async function getTaskById(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid task ID format.' });
    }

    const task = await Task.findOne({ _id: req.params.id, userId: req.session.userId });
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }

    res.json({ success: true, data: task });
  } catch (error) {
    next(error);
  }
}

async function createTask(req, res, next) {
  try {
    const errors = validateTaskPayload(req.body, false);
    if (errors.length > 0) {
      return res.status(400).json({ success: false, message: errors[0], errors });
    }

    const payload = {
      userId: req.session.userId,
      title: req.body.title.trim(),
      description: (req.body.description || '').trim(),
      category: req.body.category || 'Academic',
      deadline: new Date(req.body.deadline),
      estimatedMinutes: Number(req.body.estimatedMinutes),
      completedMinutes: Number(req.body.completedMinutes || 0),
      priority: req.body.priority || 'Medium',
      status: req.body.status || 'Pending',
      deadlineType: req.body.deadlineType || 'Flexible',
      resourceLink: (req.body.resourceLink || '').trim(),
      subtasks: Array.isArray(req.body.subtasks)
        ? req.body.subtasks.map((s) => ({
            title: s.title.trim(),
            isCompleted: Boolean(s.isCompleted),
          }))
        : [],
      completedAt: req.body.status === 'Completed' ? new Date() : null,
    };

    const task = await Task.create(payload);
    res.status(201).json({ success: true, data: task });
  } catch (error) {
    next(error);
  }
}

function reopenTask(task) {
  if (task.completedMinutes === task.estimatedMinutes) {
    task.completedMinutes = 0;
  }
  task.status = task.completedMinutes > 0 ? 'In Progress' : 'Pending';
  task.completedAt = null;
}

async function updateTask(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid task ID format.' });
    }

    const existing = await Task.findOne({ _id: req.params.id, userId: req.session.userId });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }

    const errors = validateTaskPayload(req.body, true);
    if (errors.length > 0) {
      return res.status(400).json({ success: false, message: errors[0], errors });
    }

    const nextEstimated =
      req.body.estimatedMinutes !== undefined
        ? Number(req.body.estimatedMinutes)
        : existing.estimatedMinutes;
    const nextCompleted =
      req.body.completedMinutes !== undefined
        ? Number(req.body.completedMinutes)
        : existing.completedMinutes;

    if (nextCompleted > nextEstimated) {
      return res.status(400).json({
        success: false,
        message: 'Completed duration cannot exceed estimated duration.',
      });
    }

    if (req.body.title !== undefined) existing.title = req.body.title.trim();
    if (req.body.description !== undefined) existing.description = req.body.description.trim();
    if (req.body.category !== undefined) existing.category = req.body.category;
    if (req.body.deadline !== undefined) existing.deadline = new Date(req.body.deadline);
    existing.estimatedMinutes = nextEstimated;
    existing.completedMinutes = nextCompleted;
    if (req.body.priority !== undefined) existing.priority = req.body.priority;
    if (req.body.deadlineType !== undefined) existing.deadlineType = req.body.deadlineType;
    if (req.body.resourceLink !== undefined) existing.resourceLink = req.body.resourceLink.trim();
    if (req.body.subtasks !== undefined) {
      existing.subtasks = req.body.subtasks.map((s) => ({
        _id: s._id,
        title: s.title.trim(),
        isCompleted: Boolean(s.isCompleted),
      }));
    }

    if (req.body.status !== undefined) {
      if (existing.status === 'Completed' && ['Pending', 'In Progress'].includes(req.body.status)) {
        reopenTask(existing);
      } else if (req.body.status !== existing.status) {
        existing.status = req.body.status;
        existing.completedAt = existing.status === 'Completed' ? new Date() : null;
      }
    }

    await existing.save();
    res.json({ success: true, data: existing });
  } catch (error) {
    next(error);
  }
}

async function deleteTask(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid task ID format.' });
    }

    const deleted = await Task.findOneAndDelete({
      _id: req.params.id,
      userId: req.session.userId,
    });
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }

    res.json({ success: true, message: 'Task deleted successfully.' });
  } catch (error) {
    next(error);
  }
}

async function toggleTaskStatus(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid task ID format.' });
    }

    const task = await Task.findOne({ _id: req.params.id, userId: req.session.userId });
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }

    if (task.status === 'Completed') {
      reopenTask(task);
    } else {
      task.status = 'Completed';
      task.completedAt = new Date();
    }

    await task.save();
    res.json({ success: true, data: task });
  } catch (error) {
    next(error);
  }
}

async function recordProgress(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid task ID format.' });
    }

    const task = await Task.findOne({ _id: req.params.id, userId: req.session.userId });
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }

    const { addMinutes, setCompletedMinutes } = req.body;
    let nextCompleted = task.completedMinutes;

    if (addMinutes !== undefined) {
      const added = Number(addMinutes);
      if (!Number.isInteger(added) || added < 0) {
        return res.status(400).json({
          success: false,
          message: 'Added minutes must be a non-negative whole number.',
        });
      }
      nextCompleted = Math.min(task.estimatedMinutes, task.completedMinutes + added);
    } else if (setCompletedMinutes !== undefined) {
      const val = Number(setCompletedMinutes);
      if (!Number.isInteger(val) || val < 0 || val > task.estimatedMinutes) {
        return res.status(400).json({
          success: false,
          message: 'Completed minutes must be between 0 and estimated duration.',
        });
      }
      nextCompleted = val;
    } else {
      return res.status(400).json({
        success: false,
        message: 'Provide either addMinutes or setCompletedMinutes.',
      });
    }

    task.completedMinutes = nextCompleted;
    if (nextCompleted >= task.estimatedMinutes) {
      task.status = 'Completed';
      task.completedAt = new Date();
    } else if (nextCompleted > 0 && task.status === 'Pending') {
      task.status = 'In Progress';
    }

    await task.save();
    res.json({ success: true, data: task });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
  toggleTaskStatus,
  recordProgress,
};
