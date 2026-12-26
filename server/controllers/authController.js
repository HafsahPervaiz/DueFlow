const bcrypt = require('bcrypt');
const User = require('../models/User');
const Settings = require('../models/Settings');

function startSession(req, res, next, user, status) {
  req.session.regenerate(err => {
    if (err) return next(err);
    req.session.userId = String(user._id);
    req.session.save(saveError => {
      if (saveError) return next(saveError);
      res.status(status).json({ success: true, data: user });
    });
  });
}

function validCredentials(body) {
  return typeof body?.email === 'string' &&
    /^\S+@\S+\.\S+$/.test(body.email.trim()) &&
    typeof body.password === 'string' && body.password.length > 0;
}

async function register(req, res, next) {
  try {
    if (!validCredentials(req.body) || ['firstName', 'lastName', 'headline'].some(
      key => req.body[key] !== undefined && typeof req.body[key] !== 'string'
    )) {
      return res.status(400).json({ success: false, message: 'Check your name, email and password.' });
    }
    const firstName = (req.body.firstName || '').trim();
    const lastName = (req.body.lastName || '').trim();
    const email = (req.body.email || '').trim().toLowerCase();
    const password = req.body.password || '';
    const headline = (req.body.headline || '').trim();

    if (!firstName) {
      return res.status(400).json({
        success: false,
        message: 'First name is required.',
      });
    }
    if (password.length < 6 || !password.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long and cannot be blank.',
      });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      firstName,
      lastName,
      email,
      passwordHash,
      headline,
    });

    await Settings.create({
      userId: user._id,
      displayName: user.firstName,
    });

    startSession(req, res, next, user, 201);
  } catch (error) {
    next(error);
  }
}

async function login(req, res, next) {
  try {
    if (!validCredentials(req.body)) {
      return res.status(400).json({
        success: false,
        message: 'A valid email and password are required.',
      });
    }
    const email = req.body.email.trim().toLowerCase();
    const password = req.body.password;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const matches = await bcrypt.compare(password, user.passwordHash);
    if (!matches) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    startSession(req, res, next, user, 200);
  } catch (error) {
    next(error);
  }
}

function logout(req, res, next) {
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie('dueflow.sid');
    res.json({ success: true, message: 'Logged out successfully.' });
  });
}

async function getMe(req, res, next) {
  try {
    if (!req.session || !req.session.userId) {
      return res.status(401).json({
        success: false,
        message: 'Not authenticated.',
      });
    }

    const user = await User.findById(req.session.userId);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Account not found.',
      });
    }

    res.json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
}

async function updateProfile(req, res, next) {
  try {
    const user = await User.findById(req.session.userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Account not found.',
      });
    }

    if (req.body.firstName !== undefined) {
      const fn = String(req.body.firstName).trim();
      if (!fn) {
        return res.status(400).json({
          success: false,
          message: 'First name cannot be empty.',
        });
      }
      user.firstName = fn;
    }

    if (req.body.lastName !== undefined) {
      user.lastName = String(req.body.lastName).trim();
    }

    if (req.body.headline !== undefined) {
      user.headline = String(req.body.headline).trim();
    }

    await user.save();

    await Settings.findOneAndUpdate(
      { userId: user._id },
      { displayName: user.firstName },
      { new: true }
    );

    res.json({ success: true, data: user });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  register,
  login,
  logout,
  getMe,
  updateProfile,
};
