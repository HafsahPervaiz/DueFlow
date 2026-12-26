require('dotenv').config();
const express = require('express');
const cors = require('cors');
const session = require('express-session');
const { MongoStore } = require('connect-mongo');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const taskRoutes = require('./routes/taskRoutes');
const settingsRoutes = require('./routes/settingsRoutes');
const plannerRoutes = require('./routes/plannerRoutes');
const { requireAuth, csrfProtect } = require('./middleware/authMiddleware');
const {
  notFoundHandler,
  errorHandler,
  requireDbConnection,
} = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI =
  process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/cadence_planner';

app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));

app.use(
  session({
    name: 'dueflow.sid',
    secret: process.env.SESSION_SECRET || 'dueflow-local-dev-secret-change-me',
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({
      mongoUrl: MONGO_URI,
      ttl: 7 * 24 * 60 * 60, // 7 days
    }),
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    },
  })
);

app.use('/api', csrfProtect);

app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    status: 'ok',
    dbConnected: mongoose.connection.readyState === 1,
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', requireDbConnection, authRoutes);
app.use('/api/tasks', requireDbConnection, requireAuth, taskRoutes);
app.use('/api/settings', requireDbConnection, requireAuth, settingsRoutes);
app.use('/api/planner', requireDbConnection, requireAuth, plannerRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

if (require.main === module) {
  connectDB().then(() => {
    app.listen(PORT, () => {
      console.log(`DueFlow API server running on http://localhost:${PORT}`);
    });
  });
}

module.exports = app;
