const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema(
  {
    employee_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Employee ID is required'],
    },
    date: {
      type: String, // YYYY-MM-DD string for easy querying
      required: [true, 'Date is required'],
    },
    check_in: {
      type: Date,
      default: null,
    },
    check_out: {
      type: Date,
      default: null,
    },
    total_hours: {
      type: Number,
      default: null,
    },
    status: {
      type: String,
      enum: ['present', 'absent', 'half_day', 'late'],
      default: 'present',
    },
    shift_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Shift',
      default: null,
    },
    notes: { type: String, trim: true },
    // Idempotency key to prevent duplicate check-ins
    idempotency_key: {
      type: String,
      unique: true,
      sparse: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
  }
);

// Unique constraint: one attendance record per employee per day
attendanceSchema.index({ employee_id: 1, date: 1 }, { unique: true });
attendanceSchema.index({ date: 1 });
attendanceSchema.index({ status: 1 });

// Auto-calculate total hours when check_out is set
attendanceSchema.pre('save', function (next) {
  if (this.check_in && this.check_out) {
    const diffMs = this.check_out - this.check_in;
    this.total_hours = parseFloat((diffMs / (1000 * 60 * 60)).toFixed(2));

    // Determine status
    const diffMins = diffMs / (1000 * 60);
    if (diffMins < 240) this.status = 'half_day'; // less than 4 hours
    else this.status = 'present';
  }
  next();
});

module.exports = mongoose.model('Attendance', attendanceSchema);
