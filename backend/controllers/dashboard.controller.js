const User = require('../models/User.model');
const Shift = require('../models/Shift.model');
const Attendance = require('../models/Attendance.model');
const Leave = require('../models/Leave.model');
const { sendSuccess } = require('../utils/response.utils');

const getTodayString = () => new Date().toISOString().split('T')[0];

/**
 * GET /api/dashboard/stats
 */
const getDashboardStats = async (req, res) => {
  const today = getTodayString();
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);

  const [
    totalEmployees,
    activeEmployees,
    todayPresent,
    todayShifts,
    pendingLeaves,
    monthlyAttendance,
    departmentBreakdown,
    recentLeaves,
    upcomingShifts,
  ] = await Promise.all([
    User.countDocuments({ role: 'employee' }),
    User.countDocuments({ role: 'employee', status: 'active' }),
    Attendance.countDocuments({ date: today, check_in: { $ne: null } }),
    Shift.countDocuments({
      shift_date: { $gte: new Date(today), $lte: new Date(today + 'T23:59:59') },
      status: 'scheduled',
    }),
    Leave.countDocuments({ status: 'pending' }),

    // Monthly attendance rate
    Attendance.aggregate([
      { $match: { date: { $gte: monthStart.toISOString().split('T')[0], $lte: monthEnd.toISOString().split('T')[0] } } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),

    // Employees by department
    User.aggregate([
      { $match: { role: 'employee', status: 'active' } },
      { $group: { _id: '$department', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 8 },
    ]),

    // Recent leave requests
    Leave.find({ status: 'pending' })
      .populate('employee_id', 'name email department')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),

    // Upcoming shifts (next 7 days)
    Shift.find({
      shift_date: { $gte: new Date(), $lte: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) },
      status: 'scheduled',
    })
      .populate('employee_id', 'name email')
      .sort({ shift_date: 1, start_time: 1 })
      .limit(10)
      .lean(),
  ]);

  // Monthly attendance trend (last 7 days)
  const last7Days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    last7Days.push(d.toISOString().split('T')[0]);
  }

  const attendanceTrend = await Attendance.aggregate([
    { $match: { date: { $in: last7Days } } },
    { $group: { _id: '$date', present: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } }, total: { $sum: 1 } } },
    { $sort: { _id: 1 } },
  ]);

  sendSuccess(res, 200, 'Dashboard stats fetched', {
    stats: {
      totalEmployees,
      activeEmployees,
      todayPresent,
      todayShifts,
      pendingLeaves,
      attendanceRate: activeEmployees > 0 ? Math.round((todayPresent / activeEmployees) * 100) : 0,
    },
    monthlyAttendance,
    departmentBreakdown,
    recentLeaves,
    upcomingShifts,
    attendanceTrend,
  });
};

/**
 * GET /api/dashboard/my-stats - Employee personal dashboard
 */
const getMyStats = async (req, res) => {
  const today = getTodayString();
  const monthStart = new Date();
  monthStart.setDate(1);
  const monthStartStr = monthStart.toISOString().split('T')[0];

  const [todayRecord, monthlyAttendance, pendingLeaves, upcomingShifts] = await Promise.all([
    Attendance.findOne({ employee_id: req.user._id, date: today }).lean(),
    Attendance.countDocuments({
      employee_id: req.user._id,
      date: { $gte: monthStartStr, $lte: today },
      status: 'present',
    }),
    Leave.countDocuments({ employee_id: req.user._id, status: 'pending' }),
    Shift.find({
      employee_id: req.user._id,
      shift_date: { $gte: new Date() },
      status: 'scheduled',
    })
      .sort({ shift_date: 1 })
      .limit(5)
      .lean(),
  ]);

  sendSuccess(res, 200, 'My stats fetched', {
    todayRecord,
    monthlyAttendance,
    pendingLeaves,
    upcomingShifts,
  });
};

module.exports = { getDashboardStats, getMyStats };
