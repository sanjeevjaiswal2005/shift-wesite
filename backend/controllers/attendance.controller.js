const Attendance = require('../models/Attendance.model');
const { sendSuccess, sendPaginated, getPaginationMeta, getPaginationOptions } = require('../utils/response.utils');
const AppError = require('../utils/AppError');

const getTodayString = () => new Date().toISOString().split('T')[0];

/**
 * POST /api/attendance/checkin
 */
const checkIn = async (req, res, next) => {
  const employeeId = req.user.role === 'employee' ? req.user._id : req.body.employee_id;
  if (!employeeId) return next(new AppError('employee_id is required', 400));

  const date = getTodayString();
  const idempotencyKey = `${employeeId}-${date}-checkin`;

  // Idempotent: find or create
  const existing = await Attendance.findOne({ employee_id: employeeId, date });
  if (existing) {
    if (existing.check_in) {
      return next(new AppError('Already checked in for today.', 409));
    }
  }

  const attendance = await Attendance.findOneAndUpdate(
    { employee_id: employeeId, date },
    {
      $setOnInsert: {
        employee_id: employeeId,
        date,
        idempotency_key: idempotencyKey,
      },
      $set: { check_in: new Date(), status: 'present' },
    },
    { upsert: true, new: true, runValidators: true }
  );

  sendSuccess(res, 200, 'Checked in successfully', { attendance });
};

/**
 * POST /api/attendance/checkout
 */
const checkOut = async (req, res, next) => {
  const employeeId = req.user.role === 'employee' ? req.user._id : req.body.employee_id;
  const date = getTodayString();

  const attendance = await Attendance.findOne({ employee_id: employeeId, date });
  if (!attendance) return next(new AppError('No check-in record found for today.', 400));
  if (!attendance.check_in) return next(new AppError('Must check in before checking out.', 400));
  if (attendance.check_out) return next(new AppError('Already checked out for today.', 409));

  attendance.check_out = new Date();
  await attendance.save();

  sendSuccess(res, 200, 'Checked out successfully', { attendance });
};

/**
 * GET /api/attendance
 */
const getAttendance = async (req, res) => {
  const { page, limit, skip } = getPaginationOptions(req.query);
  const { employee_id, start_date, end_date, status } = req.query;

  const filter = {};
  if (req.user.role === 'employee') filter.employee_id = req.user._id;
  else if (employee_id) filter.employee_id = employee_id;

  if (status) filter.status = status;
  if (start_date || end_date) {
    filter.date = {};
    if (start_date) filter.date.$gte = start_date;
    if (end_date) filter.date.$lte = end_date;
  }

  const [records, total] = await Promise.all([
    Attendance.find(filter)
      .populate('employee_id', 'name email department branch')
      .sort({ date: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Attendance.countDocuments(filter),
  ]);

  sendPaginated(res, records, getPaginationMeta(total, page, limit));
};

/**
 * GET /api/attendance/today - today's attendance summary
 */
const getTodayAttendance = async (req, res) => {
  const date = getTodayString();
  const records = await Attendance.find({ date })
    .populate('employee_id', 'name email department branch')
    .lean();
  sendSuccess(res, 200, "Today's attendance", { records, date });
};

/**
 * GET /api/attendance/my - current employee's own attendance
 */
const getMyAttendance = async (req, res) => {
  const { page, limit, skip } = getPaginationOptions(req.query);
  const filter = { employee_id: req.user._id };

  const [records, total] = await Promise.all([
    Attendance.find(filter).sort({ date: -1 }).skip(skip).limit(limit).lean(),
    Attendance.countDocuments(filter),
  ]);

  sendPaginated(res, records, getPaginationMeta(total, page, limit));
};

/**
 * GET /api/attendance/status - today's check-in status for current user
 */
const getMyTodayStatus = async (req, res) => {
  const date = getTodayString();
  const record = await Attendance.findOne({ employee_id: req.user._id, date }).lean();
  sendSuccess(res, 200, 'Status fetched', {
    date,
    checked_in: !!record?.check_in,
    checked_out: !!record?.check_out,
    record: record || null,
  });
};

module.exports = { checkIn, checkOut, getAttendance, getTodayAttendance, getMyAttendance, getMyTodayStatus };
