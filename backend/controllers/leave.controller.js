const Leave = require('../models/Leave.model');
const { sendSuccess, sendPaginated, getPaginationMeta, getPaginationOptions } = require('../utils/response.utils');
const AppError = require('../utils/AppError');

/**
 * POST /api/leaves - Apply for leave
 */
const applyLeave = async (req, res, next) => {
  const { leave_type, start_date, end_date, reason } = req.body;

  // Check for overlapping pending/approved leaves
  const overlap = await Leave.findOne({
    employee_id: req.user._id,
    status: { $in: ['pending', 'approved'] },
    $or: [
      { start_date: { $lte: new Date(end_date) }, end_date: { $gte: new Date(start_date) } },
    ],
  });

  if (overlap) {
    return next(new AppError('You already have a leave request overlapping these dates.', 409));
  }

  const leave = await Leave.create({
    employee_id: req.user._id,
    leave_type,
    start_date,
    end_date,
    reason,
  });

  sendSuccess(res, 201, 'Leave application submitted successfully', { leave });
};

/**
 * GET /api/leaves
 */
const getLeaves = async (req, res) => {
  const { page, limit, skip } = getPaginationOptions(req.query);
  const { employee_id, status, leave_type } = req.query;

  const filter = {};
  if (req.user.role === 'employee') {
    filter.employee_id = req.user._id;
  } else if (employee_id) {
    filter.employee_id = employee_id;
  }
  if (status) filter.status = status;
  if (leave_type) filter.leave_type = leave_type;

  const [leaves, total] = await Promise.all([
    Leave.find(filter)
      .populate('employee_id', 'name email department')
      .populate('reviewed_by', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Leave.countDocuments(filter),
  ]);

  sendPaginated(res, leaves, getPaginationMeta(total, page, limit));
};

/**
 * GET /api/leaves/:id
 */
const getLeave = async (req, res, next) => {
  const leave = await Leave.findById(req.params.id)
    .populate('employee_id', 'name email department')
    .populate('reviewed_by', 'name');

  if (!leave) return next(new AppError('Leave request not found', 404));

  // Employees can only view their own leaves
  if (req.user.role === 'employee' && leave.employee_id._id.toString() !== req.user._id.toString()) {
    return next(new AppError('Access denied', 403));
  }

  sendSuccess(res, 200, 'Leave fetched', { leave });
};

/**
 * PATCH /api/leaves/:id/review - Approve or reject
 */
const reviewLeave = async (req, res, next) => {
  const { status, rejection_reason } = req.body;

  const leave = await Leave.findById(req.params.id);
  if (!leave) return next(new AppError('Leave request not found', 404));

  if (leave.status !== 'pending') {
    return next(new AppError(`Leave has already been ${leave.status}.`, 400));
  }

  leave.status = status;
  leave.reviewed_by = req.user._id;
  leave.reviewed_at = new Date();
  if (status === 'rejected') leave.rejection_reason = rejection_reason;

  await leave.save();

  const populated = await Leave.findById(leave._id)
    .populate('employee_id', 'name email')
    .populate('reviewed_by', 'name');

  sendSuccess(res, 200, `Leave ${status} successfully`, { leave: populated });
};

/**
 * PATCH /api/leaves/:id/cancel - Employee cancels their own pending leave
 */
const cancelLeave = async (req, res, next) => {
  const leave = await Leave.findById(req.params.id);
  if (!leave) return next(new AppError('Leave not found', 404));

  if (leave.employee_id.toString() !== req.user._id.toString()) {
    return next(new AppError('Access denied', 403));
  }
  if (leave.status !== 'pending') {
    return next(new AppError('Only pending leaves can be cancelled.', 400));
  }

  leave.status = 'cancelled';
  await leave.save();

  sendSuccess(res, 200, 'Leave cancelled successfully', { leave });
};

module.exports = { applyLeave, getLeaves, getLeave, reviewLeave, cancelLeave };
