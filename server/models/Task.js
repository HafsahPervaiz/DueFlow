const mongoose = require('mongoose');

const subtaskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Subtask title is required'],
      trim: true,
      maxlength: [200, 'Subtask title cannot exceed 200 characters'],
    },
    isCompleted: {
      type: Boolean,
      default: false,
    },
  },
  { _id: true }
);

const taskSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
      default: null,
    },
    title: {
      type: String,
      required: [true, 'Task title is required'],
      trim: true,
      minlength: [1, 'Task title cannot be empty'],
      maxlength: [150, 'Task title cannot exceed 150 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    category: {
      type: String,
      enum: {
        values: ['Academic', 'Internship', 'Work', 'Personal', 'Other'],
        message: 'Category must be Academic, Internship, Work, Personal, or Other',
      },
      default: 'Academic',
    },
    deadline: {
      type: Date,
      required: [true, 'Deadline date and time is required'],
    },
    estimatedMinutes: {
      type: Number,
      required: [true, 'Estimated duration is required'],
      min: [5, 'Estimated duration must be at least 5 minutes'],
      max: [10080, 'Estimated duration cannot exceed 168 hours (10080 minutes)'],
      validate: {
        validator: Number.isInteger,
        message: 'Estimated duration must be a whole number of minutes',
      },
    },
    completedMinutes: {
      type: Number,
      default: 0,
      min: [0, 'Completed duration cannot be negative'],
      validate: [
        {
          validator: Number.isInteger,
          message: 'Completed duration must be a whole number of minutes',
        },
        {
          validator: function (val) {
            return val <= this.estimatedMinutes;
          },
          message: 'Completed duration cannot exceed estimated duration',
        },
      ],
    },
    priority: {
      type: String,
      enum: {
        values: ['High', 'Medium', 'Low'],
        message: 'Priority must be High, Medium, or Low',
      },
      default: 'Medium',
    },
    status: {
      type: String,
      enum: {
        values: ['Pending', 'In Progress', 'Completed'],
        message: 'Status must be Pending, In Progress, or Completed',
      },
      default: 'Pending',
    },
    deadlineType: {
      type: String,
      enum: {
        values: ['Fixed', 'Flexible'],
        message: 'Deadline type must be Fixed or Flexible',
      },
      default: 'Flexible',
    },
    resourceLink: {
      type: String,
      trim: true,
      default: '',
      validate: {
        validator: function (val) {
          if (!val) return true;
          try {
            const parsed = new URL(val);
            return parsed.protocol === 'http:' || parsed.protocol === 'https:';
          } catch {
            return false;
          }
        },
        message: 'Resource link must be a valid http:// or https:// URL',
      },
    },
    subtasks: {
      type: [subtaskSchema],
      default: [],
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

taskSchema.virtual('remainingMinutes').get(function () {
  if (this.status === 'Completed') return 0;
  return Math.max(0, this.estimatedMinutes - (this.completedMinutes || 0));
});

module.exports = mongoose.model('Task', taskSchema);
