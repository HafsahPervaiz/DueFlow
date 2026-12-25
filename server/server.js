require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const taskRoutes = require('./routes/taskRoutes');
const settingsRoutes = require('./routes/settingsRoutes');
const plannerRoutes = require('./routes/plannerRoutes');
const {
  notFoundHandler,
  errorHandler,
  requireDbConnection,
} = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
  })
);
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    status: 'ok',
    dbConnected: mongoose.connection.readyState === 1,
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/tasks', requireDbConnection, taskRoutes);
app.use('/api/settings', requireDbConnection, settingsRoutes);
app.use('/api/planner', requireDbConnection, plannerRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

if (require.main === module) {
  connectDB().then(() => {
    app.listen(PORT, () => {
      console.log(`Cadence API server running on http://localhost:${PORT}`);
    });
  });
}

module.exports = app;
