const User = require('../models/User.model');
const { sendSuccess, sendPaginated, getPaginationMeta, getPaginationOptions } = require('../utils/response.utils');
const AppError = require('../utils/AppError');

/**
 * GET /api/employees - List employees with pagination, search, filters
 */
const getEmployees = async (req, res) => {
  const { page, limit, skip } = getPaginationOptions(req.query);
  const { search, department, branch, status, role } = req.query;

  const filter = {};

  // Role-based filtering: managers only see their direct reports
  if (req.user.role === 'manager') {
    filter.manager_id = req.user._id;
  }

  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
      { designation: { $regex: search, $options: 'i' } },
    ];
  }
  if (department) filter.department = { $regex: department, $options: 'i' };
  if (branch) filter.branch = { $regex: branch, $options: 'i' };
  if (status) filter.status = status;
  if (role) filter.role = role;

  const [employees, total] = await Promise.all([
    User.find(filter)
      .select('-password -refreshToken')
      .populate('manager_id', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    User.countDocuments(filter),
  ]);

  sendPaginated(res, employees, getPaginationMeta(total, page, limit));
};

/**
 * GET /api/employees/:id
 */
const getEmployee = async (req, res, next) => {
  const employee = await User.findById(req.params.id)
    .select('-password -refreshToken')
    .populate('manager_id', 'name email department');

  if (!employee) return next(new AppError('Employee not found', 404));

  // Managers can only view their own employees
  if (
    req.user.role === 'manager' &&
    employee.manager_id?.toString() !== req.user._id.toString() &&
    employee._id.toString() !== req.user._id.toString()
  ) {
    return next(new AppError('Access denied', 403));
  }

  sendSuccess(res, 200, 'Employee fetched', { employee });
};

/**
 * POST /api/employees
 */
const createEmployee = async (req, res, next) => {
  const { email } = req.body;

  const exists = await User.findOne({ email });
  if (exists) return next(new AppError('An employee with this email already exists.', 409));

  const employee = await User.create(req.body);
  const userObj = employee.toJSON();

  sendSuccess(res, 201, 'Employee created successfully', { employee: userObj });
};

/**
 * PUT /api/employees/:id
 */
const updateEmployee = async (req, res, next) => {
  const employee = await User.findByIdAndUpdate(
    req.params.id,
    { $set: req.body },
    { new: true, runValidators: true }
  ).select('-password -refreshToken');

  if (!employee) return next(new AppError('Employee not found', 404));

  sendSuccess(res, 200, 'Employee updated successfully', { employee });
};

/**
 * DELETE /api/employees/:id (soft delete by setting status=inactive)
 */
const deleteEmployee = async (req, res, next) => {
  const employee = await User.findById(req.params.id);
  if (!employee) return next(new AppError('Employee not found', 404));

  if (employee._id.toString() === req.user._id.toString()) {
    return next(new AppError('You cannot deactivate your own account.', 400));
  }

  employee.status = 'inactive';
  await employee.save({ validateBeforeSave: false });

  sendSuccess(res, 200, 'Employee deactivated successfully');
};

/**
 * GET /api/employees/managers - Get list of managers for dropdown
 */
const getManagers = async (req, res) => {
  const managers = await User.find({ role: { $in: ['manager', 'admin'] }, status: 'active' })
    .select('name email department')
    .sort({ name: 1 })
    .lean();
  sendSuccess(res, 200, 'Managers fetched', { managers });
};

module.exports = { getEmployees, getEmployee, createEmployee, updateEmployee, deleteEmployee, getManagers };
