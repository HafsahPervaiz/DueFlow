const mongoose = require('mongoose');

const timePattern = /^([01]\d|2[0-3]):([0-5]\d)$/;
const datePattern = /^\d{4}-\d{2}-\d{2}$/;

const dayAvailabilitySchema = new mongoose.Schema(
  {
    isAvailable: {
      type: Boolean,
      default: true,
    },
    startTime: {
      type: String,
      default: '09:00',
      match: [timePattern, 'Start time must be in HH:MM format'],
    },
    endTime: {
      type: String,
      default: '21:00',
      match: [timePattern, 'End time must be in HH:MM format'],
    },
    productiveMinutes: {
      type: Number,
      default: 240,
      min: [0, 'Productive minutes cannot be negative'],
      max: [1440, 'Productive minutes cannot exceed 24 hours (1440 minutes)'],
    },
  },
  { _id: false }
);

const dateOverrideSchema = new mongoose.Schema(
  {
    date: {
      type: String,
      required: [true, 'Override date (YYYY-MM-DD) is required'],
      match: [datePattern, 'Override date must be in YYYY-MM-DD format'],
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    startTime: {
      type: String,
      default: '09:00',
      match: [timePattern, 'Start time must be in HH:MM format'],
    },
    endTime: {
      type: String,
      default: '21:00',
      match: [timePattern, 'End time must be in HH:MM format'],
    },
    productiveMinutes: {
      type: Number,
      default: 240,
      min: [0, 'Productive minutes cannot be negative'],
      max: [1440, 'Productive minutes cannot exceed 24 hours (1440 minutes)'],
    },
    note: {
      type: String,
      trim: true,
      default: '',
      maxlength: [120, 'Note cannot exceed 120 characters'],
    },
  },
  { _id: true }
);

const defaultWeekday = () => ({
  isAvailable: true,
  startTime: '09:00',
  endTime: '21:00',
  productiveMinutes: 240,
});

const defaultWeekend = () => ({
  isAvailable: true,
  startTime: '10:00',
  endTime: '18:00',
  productiveMinutes: 180,
});

const settingsSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      unique: true,
      sparse: true,
    },
    key: {
      type: String,
      default: 'default',
    },
    displayName: {
      type: String,
      trim: true,
      default: 'User',
      minlength: [1, 'Display name cannot be empty'],
      maxlength: [60, 'Display name cannot exceed 60 characters'],
    },
    weeklyAvailability: {
      monday: { type: dayAvailabilitySchema, default: defaultWeekday },
      tuesday: { type: dayAvailabilitySchema, default: defaultWeekday },
      wednesday: { type: dayAvailabilitySchema, default: defaultWeekday },
      thursday: { type: dayAvailabilitySchema, default: defaultWeekday },
      friday: { type: dayAvailabilitySchema, default: defaultWeekday },
      saturday: { type: dayAvailabilitySchema, default: defaultWeekend },
      sunday: { type: dayAvailabilitySchema, default: defaultWeekend },
    },
    dateOverrides: {
      type: [dateOverrideSchema],
      default: [],
    },
    theme: {
      type: String,
      enum: ['light', 'dark'],
      default: 'light',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Settings', settingsSchema);
