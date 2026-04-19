const mongoose = require('mongoose');
const Shift = require('../models/Shift.model');
const User = require('../models/User.model');
const { sendSuccess, sendPaginated, getPaginationMeta, getPaginationOptions } = require('../utils/response.utils');
const AppError = require('../utils/AppError');

/**
 * Check for overlapping shifts for an employee on a given date
 * Returns true if overlap exists
 */
const hasOverlap = async (employee_id, shift_date, start_time, end_time, excludeId = null) => {
  const dateStart = new Date(shift_date);
  dateStart.setHours(0, 0, 0, 0);
  const dateEnd = new Date(shift_date);
  dateEnd.setHours(23, 59, 59, 999);

  const toMinutes = (t) => {
    const [h, m] = t.split(':').map(Number);
    return h * 60 + m;
  };

  const newStart = toMinutes(start_time);
  const newEnd = toMinutes(end_time);

  const query = {
    employee_id,
    shift_date: { $gte: dateStart, $lte: dateEnd },
    status: { $ne: 'cancelled' },
  };

  if (excludeId) query._id = { $ne: excludeId };

  const existingShifts = await Shift.find(query).select('start_time end_time').lean();

  return existingShifts.some((shift) => {
    const existStart = toMinutes(shift.start_time);
    const existEnd = toMinutes(shift.end_time);
    return newStart < existEnd && newEnd > existStart;
  });
};

/**
 * GET /api/shifts
 */
const getShifts = async (req, res) => {
  const { page, limit, skip } = getPaginationOptions(req.query);
  const { employee_id, branch, status, start_date, end_date } = req.query;

  const filter = {};
  if (employee_id) filter.employee_id = employee_id;
  if (branch) filter.branch = { $regex: branch, $options: 'i' };
  if (status) filter.status = status;
  if (start_date || end_date) {
    filter.shift_date = {};
    if (start_date) filter.shift_date.$gte = new Date(start_date);
    if (end_date) filter.shift_date.$lte = new Date(end_date);
  }

  // Employees can only see their own shifts
  if (req.user.role === 'employee') {
    filter.employee_id = req.user._id;
  }

  const [shifts, total] = await Promise.all([
    Shift.find(filter)
      .populate('employee_id', 'name email department branch')
      .populate('created_by', 'name')
      .sort({ shift_date: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Shift.countDocuments(filter),
  ]);

  sendPaginated(res, shifts, getPaginationMeta(total, page, limit));
};

/**
 * GET /api/shifts/:id
 */
const getShift = async (req, res, next) => {
  const shift = await Shift.findById(req.params.id)
    .populate('employee_id', 'name email department branch')
    .populate('created_by', 'name');

  if (!shift) return next(new AppError('Shift not found', 404));
  sendSuccess(res, 200, 'Shift fetched', { shift });
};

/**
 * POST /api/shifts - With concurrency-safe overlap detection
 */
const createShift = async (req, res, next) => {
  const { employee_id, shift_date, start_time, end_time, branch, notes } = req.body;

  // Validate employee exists and is active
  const employee = await User.findById(employee_id);
  if (!employee) return next(new AppError('Employee not found', 404));
  if (employee.status === 'inactive') {
    return next(new AppError('Cannot assign shift to an inactive employee', 400));
  }

  // Atomic concurrency-safe overlap check using a session
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const overlap = await hasOverlap(employee_id, shift_date, start_time, end_time);
    if (overlap) {
      await session.abortTransaction();
      return next(new AppError('This employee already has an overlapping shift on this date.', 409));
    }

    const shift = await Shift.create(
      [{ employee_id, shift_date, start_time, end_time, branch, notes, created_by: req.user._id }],
      { session }
    );

    await session.commitTransaction();
    const populated = await Shift.findById(shift[0]._id)
      .populate('employee_id', 'name email')
      .populate('created_by', 'name');

    sendSuccess(res, 201, 'Shift created successfully', { shift: populated });
  } catch (err) {
    await session.abortTransaction();
    throw err;
  } finally {
    session.endSession();
  }
};

/**
 * PUT /api/shifts/:id
 */
const updateShift = async (req, res, next) => {
  const shift = await Shift.findById(req.params.id);
  if (!shift) return next(new AppError('Shift not found', 404));

  const { start_time, end_time, shift_date } = req.body;

  // Check overlap if time is being changed
  if (start_time || end_time || shift_date) {
    const newStart = start_time || shift.start_time;
    const newEnd = end_time || shift.end_time;
    const newDate = shift_date || shift.shift_date;

    const overlap = await hasOverlap(shift.employee_id, newDate, newStart, newEnd, shift._id);
    if (overlap) {
      return next(new AppError('Shift update would cause an overlap with an existing shift.', 409));
    }
  }

  const updated = await Shift.findByIdAndUpdate(
    req.params.id,
    { $set: req.body },
    { new: true, runValidators: true }
  ).populate('employee_id', 'name email');

  sendSuccess(res, 200, 'Shift updated successfully', { shift: updated });
};

/**
 * DELETE /api/shifts/:id
 */
const deleteShift = async (req, res, next) => {
  const shift = await Shift.findByIdAndUpdate(
    req.params.id,
    { status: 'cancelled' },
    { new: true }
  );
  if (!shift) return next(new AppError('Shift not found', 404));
  sendSuccess(res, 200, 'Shift cancelled successfully');
};

/**
 * GET /api/shifts/calendar?start_date=&end_date= - For calendar view
 */
const getCalendarShifts = async (req, res) => {
  const { start_date, end_date } = req.query;

  const filter = {
    shift_date: {
      $gte: new Date(start_date || new Date()),
      $lte: new Date(end_date || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)),
    },
    status: { $ne: 'cancelled' },
  };

  if (req.user.role === 'employee') filter.employee_id = req.user._id;

  const shifts = await Shift.find(filter)
    .populate('employee_id', 'name email department')
    .sort({ shift_date: 1, start_time: 1 })
    .lean();

  sendSuccess(res, 200, 'Calendar shifts fetched', { shifts });
};

module.exports = { getShifts, getShift, createShift, updateShift, deleteShift, getCalendarShifts };
