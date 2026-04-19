const express = require('express');
const router = express.Router();
const { getDashboardStats, getMyStats } = require('../controllers/dashboard.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

router.use(protect);

router.get('/stats', authorize('admin', 'manager'), getDashboardStats);
router.get('/my-stats', getMyStats);

module.exports = router;
