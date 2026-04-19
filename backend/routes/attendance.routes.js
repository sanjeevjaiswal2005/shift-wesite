const express = require('express');
const router = express.Router();
const {
  checkIn, checkOut, getAttendance, getTodayAttendance, getMyAttendance, getMyTodayStatus,
} = require('../controllers/attendance.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

router.use(protect);

router.post('/checkin', checkIn);
router.post('/checkout', checkOut);
router.get('/today', authorize('admin', 'manager'), getTodayAttendance);
router.get('/my', getMyAttendance);
router.get('/status', getMyTodayStatus);
router.get('/', authorize('admin', 'manager'), getAttendance);

module.exports = router;
