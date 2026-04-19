const mongoose = require('mongoose');

const shiftSchema = new mongoose.Schema(
  {
    employee_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Employee ID is required'],
    },
    shift_date: {
      type: Date,
      required: [true, 'Shift date is required'],
    },
    start_time: {
      type: String,
      required: [true, 'Start time is required'],
      match: [/^([01]\d|2[0-3]):([0-5]\d)$/, 'Start time must be in HH:MM format'],
    },
    end_time: {
      type: String,
      required: [true, 'End time is required'],
      match: [/^([01]\d|2[0-3]):([0-5]\d)$/, 'End time must be in HH:MM format'],
    },
    branch: {
      type: String,
      required: [true, 'Branch is required'],
      trim: true,
    },
    status: {
      type: String,
      enum: ['scheduled', 'completed', 'cancelled', 'missed'],
      default: 'scheduled',
    },
    notes: { type: String, trim: true },
    created_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    // Optimistic locking for concurrency
    __v: { type: Number, select: false },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes for performance and uniqueness
shiftSchema.index({ employee_id: 1, shift_date: 1 });
shiftSchema.index({ shift_date: 1 });
shiftSchema.index({ branch: 1 });
shiftSchema.index({ status: 1 });
// Compound index to support overlap detection queries
shiftSchema.index({ employee_id: 1, shift_date: 1, start_time: 1, end_time: 1 });

// Virtual for duration in minutes
shiftSchema.virtual('duration_minutes').get(function () {
  if (!this.start_time || !this.end_time) return null;
  const [sh, sm] = this.start_time.split(':').map(Number);
  const [eh, em] = this.end_time.split(':').map(Number);
  let start = sh * 60 + sm;
  let end = eh * 60 + em;
  if (end < start) end += 24 * 60; // overnight shift
  return end - start;
});

module.exports = mongoose.model('Shift', shiftSchema);
