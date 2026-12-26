const Settings = require('../models/Settings');

async function getOrCreateSettings(userId, fallbackName = 'User') {
  let settings = await Settings.findOne({ userId });
  if (!settings) {
    settings = await Settings.create({ userId, displayName: fallbackName });
  }
  return settings;
}

function validateDayBlock(day, label) {
  if (!day || typeof day !== 'object') {
    return `${label} availability must be an object.`;
  }
  const timePattern = /^([01]\d|2[0-3]):([0-5]\d)$/;
  if (!timePattern.test(day.startTime || '') || !timePattern.test(day.endTime || '')) {
    return `${label} start and end times must be in HH:MM format.`;
  }
  if (day.isAvailable && day.startTime >= day.endTime) {
    return `${label} end time must be after start time.`;
  }
  const mins = Number(day.productiveMinutes);
  if (!Number.isInteger(mins) || mins < 0 || mins > 1440) {
    return `${label} productive minutes must be between 0 and 1440.`;
  }
  return null;
}

async function getSettings(req, res, next) {
  try {
    const settings = await getOrCreateSettings(req.session.userId);
    res.json({ success: true, data: settings });
  } catch (error) {
    next(error);
  }
}

async function updateSettings(req, res, next) {
  try {
    const settings = await getOrCreateSettings(req.session.userId);
    const { displayName, weeklyAvailability, dateOverrides, theme } = req.body;

    if (displayName !== undefined) {
      if (typeof displayName !== 'string' || displayName.trim().length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Display name cannot be empty.',
        });
      }
      settings.displayName = displayName.trim();
    }

    if (theme !== undefined) {
      if (!['light', 'dark'].includes(theme)) {
        return res.status(400).json({
          success: false,
          message: 'Theme must be light or dark.',
        });
      }
      settings.theme = theme;
    }

    if (weeklyAvailability !== undefined) {
      const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
      for (const dayKey of days) {
        if (weeklyAvailability[dayKey]) {
          const err = validateDayBlock(weeklyAvailability[dayKey], dayKey);
          if (err) {
            return res.status(400).json({ success: false, message: err });
          }
          settings.weeklyAvailability[dayKey] = {
            isAvailable: Boolean(weeklyAvailability[dayKey].isAvailable),
            startTime: weeklyAvailability[dayKey].startTime,
            endTime: weeklyAvailability[dayKey].endTime,
            productiveMinutes: Number(weeklyAvailability[dayKey].productiveMinutes),
          };
        }
      }
    }

    if (dateOverrides !== undefined) {
      if (!Array.isArray(dateOverrides)) {
        return res.status(400).json({
          success: false,
          message: 'Date overrides must be an array.',
        });
      }
      for (let i = 0; i < dateOverrides.length; i++) {
        const item = dateOverrides[i];
        if (!/^\d{4}-\d{2}-\d{2}$/.test(item.date || '')) {
          return res.status(400).json({
            success: false,
            message: `Override #${i + 1} must have a valid YYYY-MM-DD date.`,
          });
        }
        const err = validateDayBlock(item, `Override (${item.date})`);
        if (err) {
          return res.status(400).json({ success: false, message: err });
        }
      }
      settings.dateOverrides = dateOverrides.map((o) => ({
        date: o.date,
        isAvailable: Boolean(o.isAvailable),
        startTime: o.startTime || '09:00',
        endTime: o.endTime || '21:00',
        productiveMinutes: Number(o.productiveMinutes || 0),
        note: (o.note || '').trim(),
      }));
    }

    await settings.save();
    res.json({ success: true, data: settings });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getSettings,
  updateSettings,
  getOrCreateSettings,
};
