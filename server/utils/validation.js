const mongoose = require('mongoose');

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

function validateTaskPayload(body, isUpdate = false) {
  const errors = [];

  if (!isUpdate || body.title !== undefined) {
    if (typeof body.title !== 'string' || body.title.trim().length === 0) {
      errors.push('Task title is required and cannot be empty or whitespace.');
    } else if (body.title.trim().length > 150) {
      errors.push('Task title cannot exceed 150 characters.');
    }
  }

  if (!isUpdate || body.deadline !== undefined) {
    const parsedDate = new Date(body.deadline);
    if (!body.deadline || Number.isNaN(parsedDate.getTime())) {
      errors.push('A valid deadline date and time is required.');
    }
  }

  if (!isUpdate || body.estimatedMinutes !== undefined) {
    const est = Number(body.estimatedMinutes);
    if (!Number.isInteger(est) || est < 5 || est > 10080) {
      errors.push('Estimated duration must be a whole number between 5 and 10080 minutes.');
    }
  }

  if (body.completedMinutes !== undefined) {
    const comp = Number(body.completedMinutes);
    if (!Number.isInteger(comp) || comp < 0) {
      errors.push('Completed duration must be a non-negative whole number of minutes.');
    }
    if (body.estimatedMinutes !== undefined && comp > Number(body.estimatedMinutes)) {
      errors.push('Completed duration cannot exceed estimated duration.');
    }
  }

  if (body.resourceLink !== undefined && body.resourceLink.trim() !== '') {
    try {
      const url = new URL(body.resourceLink.trim());
      if (url.protocol !== 'http:' && url.protocol !== 'https:') {
        errors.push('Resource link must start with http:// or https://');
      }
    } catch {
      errors.push('Resource link must be a valid URL.');
    }
  }

  if (body.subtasks !== undefined) {
    if (!Array.isArray(body.subtasks)) {
      errors.push('Subtasks must be an array.');
    } else {
      body.subtasks.forEach((sub, idx) => {
        if (!sub || typeof sub.title !== 'string' || sub.title.trim().length === 0) {
          errors.push(`Subtask #${idx + 1} must have a non-empty title.`);
        }
      });
    }
  }

  return errors;
}

module.exports = {
  isValidObjectId,
  validateTaskPayload,
};
