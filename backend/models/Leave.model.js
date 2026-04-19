const mongoose = require('mongoose');

const leaveSchema = new mongoose.Schema(
  {
    employee_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Employee ID is required'],
    },
    leave_type: {
      type: String,
      enum: ['annual', 'sick', 'casual', 'maternity', 'paternity', 'unpaid', 'other'],
      required: [true, 'Leave type is required'],
    },
    start_date: {
      type: Date,
      required: [true, 'Start date is required'],
    },
    end_date: {
      type: Date,
      required: [true, 'End date is required'],
    },
    total_days: {
      type: Number,
    },
    reason: {
      type: String,
      required: [true, 'Reason is required'],
      trim: true,
      maxlength: 500,
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'cancelled'],
      default: 'pending',
    },
    reviewed_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewed_at: { type: Date, default: null },
    rejection_reason: { type: String, trim: true },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
  }
);

// Indexes
leaveSchema.index({ employee_id: 1 });
leaveSchema.index({ status: 1 });
leaveSchema.index({ start_date: 1, end_date: 1 });

// Auto-calculate total days
leaveSchema.pre('save', function (next) {
  if (this.start_date && this.end_date) {
    const diff = this.end_date - this.start_date;
    this.total_days = Math.ceil(diff / (1000 * 60 * 60 * 24)) + 1;
  }
  next();
});

// Validate end_date >= start_date
leaveSchema.path('end_date').validate(function (value) {
  return value >= this.start_date;
}, 'End date must be on or after start date');

module.exports = mongoose.model('Leave', leaveSchema);
