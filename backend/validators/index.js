const Joi = require('joi');

// ─── Auth Validators ────────────────────────────────────────────
const registerSchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
  role: Joi.string().valid('admin', 'manager', 'employee').default('employee'),
  department: Joi.string().max(100).optional().allow(''),
  branch: Joi.string().max(100).optional().allow(''),
  designation: Joi.string().max(100).optional().allow(''),
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

// ─── Employee Validators ────────────────────────────────────────
const createEmployeeSchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
  role: Joi.string().valid('admin', 'manager', 'employee').default('employee'),
  department: Joi.string().max(100).optional().allow(''),
  branch: Joi.string().max(100).optional().allow(''),
  designation: Joi.string().max(100).optional().allow(''),
  joining_date: Joi.date().optional(),
  status: Joi.string().valid('active', 'inactive', 'on_leave').default('active'),
  manager_id: Joi.string().optional().allow(null, ''),
});

const updateEmployeeSchema = Joi.object({
  name: Joi.string().min(2).max(100).optional(),
  department: Joi.string().max(100).optional().allow(''),
  branch: Joi.string().max(100).optional().allow(''),
  designation: Joi.string().max(100).optional().allow(''),
  joining_date: Joi.date().optional(),
  status: Joi.string().valid('active', 'inactive', 'on_leave').optional(),
  manager_id: Joi.string().optional().allow(null, ''),
  role: Joi.string().valid('admin', 'manager', 'employee').optional(),
});

// ─── Shift Validators ───────────────────────────────────────────
const createShiftSchema = Joi.object({
  employee_id: Joi.string().required(),
  shift_date: Joi.date().required(),
  start_time: Joi.string()
    .pattern(/^([01]\d|2[0-3]):([0-5]\d)$/)
    .required()
    .messages({ 'string.pattern.base': 'start_time must be in HH:MM (24-hour) format' }),
  end_time: Joi.string()
    .pattern(/^([01]\d|2[0-3]):([0-5]\d)$/)
    .required()
    .messages({ 'string.pattern.base': 'end_time must be in HH:MM (24-hour) format' }),
  branch: Joi.string().required(),
  notes: Joi.string().max(500).optional().allow(''),
});

const updateShiftSchema = Joi.object({
  shift_date: Joi.date().optional(),
  start_time: Joi.string()
    .pattern(/^([01]\d|2[0-3]):([0-5]\d)$/)
    .optional(),
  end_time: Joi.string()
    .pattern(/^([01]\d|2[0-3]):([0-5]\d)$/)
    .optional(),
  branch: Joi.string().optional(),
  status: Joi.string().valid('scheduled', 'completed', 'cancelled', 'missed').optional(),
  notes: Joi.string().max(500).optional().allow(''),
});

// ─── Leave Validators ───────────────────────────────────────────
const createLeaveSchema = Joi.object({
  leave_type: Joi.string()
    .valid('annual', 'sick', 'casual', 'maternity', 'paternity', 'unpaid', 'other')
    .required(),
  start_date: Joi.date().min('now').required(),
  end_date: Joi.date().min(Joi.ref('start_date')).required(),
  reason: Joi.string().max(500).required(),
});

const reviewLeaveSchema = Joi.object({
  status: Joi.string().valid('approved', 'rejected').required(),
  rejection_reason: Joi.string().max(500).when('status', {
    is: 'rejected',
    then: Joi.required(),
    otherwise: Joi.optional().allow(''),
  }),
});

// ─── Validator Middleware Factory ───────────────────────────────
const validate = (schema) => (req, res, next) => {
  const { error, value } = schema.validate(req.body, {
    abortEarly: false,
    stripUnknown: true,
  });

  if (error) {
    const messages = error.details.map((d) => d.message).join('; ');
    return res.status(422).json({ success: false, message: messages });
  }

  req.body = value;
  next();
};

module.exports = {
  validate,
  registerSchema,
  loginSchema,
  createEmployeeSchema,
  updateEmployeeSchema,
  createShiftSchema,
  updateShiftSchema,
  createLeaveSchema,
  reviewLeaveSchema,
};
