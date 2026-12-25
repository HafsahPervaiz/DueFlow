const express = require('express');
const {
  getPlannerOverview,
  getAvailableTimeMatches,
  loadSampleData,
} = require('../controllers/plannerController');

const router = express.Router();

router.get('/', getPlannerOverview);
router.get('/available-time', getAvailableTimeMatches);
router.post('/seed', loadSampleData);

module.exports = router;
