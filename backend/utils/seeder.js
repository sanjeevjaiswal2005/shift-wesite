require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User.model');
const Shift = require('../models/Shift.model');
const Attendance = require('../models/Attendance.model');
const Leave = require('../models/Leave.model');

const connectDB = require('../config/database');

const seed = async () => {
  await connectDB();

  console.log('🌱 Seeding database...');

  // Clear existing data
  await Promise.all([
    User.deleteMany({}),
    Shift.deleteMany({}),
    Attendance.deleteMany({}),
    Leave.deleteMany({}),
  ]);

  // Create admin
  const admin = await User.create({
    name: 'Alex Morgan',
    email: 'admin@shiftpro.com',
    password: 'password123',
    role: 'admin',
    department: 'Administration',
    branch: 'HQ',
    designation: 'System Administrator',
    status: 'active',
  });

  // Create managers
  const managers = await User.create([
    {
      name: 'Sarah Chen',
      email: 'sarah.chen@shiftpro.com',
      password: 'password123',
      role: 'manager',
      department: 'Engineering',
      branch: 'HQ',
      designation: 'Engineering Manager',
      status: 'active',
    },
    {
      name: 'James Wilson',
      email: 'james.wilson@shiftpro.com',
      password: 'password123',
      role: 'manager',
      department: 'Operations',
      branch: 'Branch A',
      designation: 'Operations Manager',
      status: 'active',
    },
  ]);

  // Create employees
  const employeeData = [
    { name: 'Emily Rodriguez', email: 'emily.r@shiftpro.com', department: 'Engineering', branch: 'HQ', designation: 'Frontend Developer', manager_id: managers[0]._id },
    { name: 'Michael Park', email: 'michael.p@shiftpro.com', department: 'Engineering', branch: 'HQ', designation: 'Backend Developer', manager_id: managers[0]._id },
    { name: 'Priya Patel', email: 'priya.p@shiftpro.com', department: 'Engineering', branch: 'HQ', designation: 'QA Engineer', manager_id: managers[0]._id },
    { name: 'David Kim', email: 'david.k@shiftpro.com', department: 'Operations', branch: 'Branch A', designation: 'Operations Analyst', manager_id: managers[1]._id },
    { name: 'Lisa Thompson', email: 'lisa.t@shiftpro.com', department: 'Operations', branch: 'Branch A', designation: 'Logistics Coordinator', manager_id: managers[1]._id },
    { name: 'Marcus Johnson', email: 'marcus.j@shiftpro.com', department: 'HR', branch: 'HQ', designation: 'HR Specialist', manager_id: managers[0]._id },
    { name: 'Nina Sharma', email: 'nina.s@shiftpro.com', department: 'Finance', branch: 'HQ', designation: 'Financial Analyst', manager_id: managers[0]._id },
    { name: 'Carlos Rivera', email: 'carlos.r@shiftpro.com', department: 'Operations', branch: 'Branch B', designation: 'Field Coordinator', manager_id: managers[1]._id, status: 'on_leave' },
  ];

  const employees = await User.create(
    employeeData.map((e) => ({ ...e, password: 'password123', role: 'employee', status: e.status || 'active' }))
  );

  // Create shifts (next 14 days + past 7 days)
  const allStaff = [admin, ...managers, ...employees];
  const shifts = [];
  const today = new Date();

  for (let dayOffset = -7; dayOffset <= 14; dayOffset++) {
    const shiftDate = new Date(today);
    shiftDate.setDate(today.getDate() + dayOffset);

    // Skip weekends
    if (shiftDate.getDay() === 0 || shiftDate.getDay() === 6) continue;

    employees.slice(0, 6).forEach((emp, i) => {
      const timeSlots = [
        { start: '09:00', end: '17:00' },
        { start: '08:00', end: '16:00' },
        { start: '10:00', end: '18:00' },
        { start: '07:00', end: '15:00' },
      ];
      const slot = timeSlots[i % timeSlots.length];
      const status = dayOffset < 0 ? 'completed' : 'scheduled';

      shifts.push({
        employee_id: emp._id,
        shift_date: shiftDate,
        start_time: slot.start,
        end_time: slot.end,
        branch: emp.branch || 'HQ',
        status,
        created_by: admin._id,
      });
    });
  }

  await Shift.insertMany(shifts);

  // Create attendance for past 7 days
  const attendanceRecords = [];
  for (let dayOffset = -7; dayOffset <= 0; dayOffset++) {
    const d = new Date(today);
    d.setDate(today.getDate() + dayOffset);
    if (d.getDay() === 0 || d.getDay() === 6) continue;

    const dateStr = d.toISOString().split('T')[0];

    employees.slice(0, 5).forEach((emp, i) => {
      const checkInTime = new Date(d);
      checkInTime.setHours(9, Math.floor(Math.random() * 30), 0, 0);
      const checkOutTime = new Date(d);
      checkOutTime.setHours(17, Math.floor(Math.random() * 30), 0, 0);

      // Skip 10% of days (absent)
      if (Math.random() > 0.9) return;

      attendanceRecords.push({
        employee_id: emp._id,
        date: dateStr,
        check_in: checkInTime,
        check_out: dayOffset < 0 ? checkOutTime : null,
        status: 'present',
        idempotency_key: `${emp._id}-${dateStr}-checkin`,
      });
    });
  }

  await Attendance.insertMany(attendanceRecords);

  // Create leave requests
  await Leave.create([
    {
      employee_id: employees[0]._id,
      leave_type: 'annual',
      start_date: new Date(today.getFullYear(), today.getMonth(), today.getDate() + 5),
      end_date: new Date(today.getFullYear(), today.getMonth(), today.getDate() + 8),
      reason: 'Family vacation',
      status: 'pending',
    },
    {
      employee_id: employees[1]._id,
      leave_type: 'sick',
      start_date: new Date(today.getFullYear(), today.getMonth(), today.getDate() + 2),
      end_date: new Date(today.getFullYear(), today.getMonth(), today.getDate() + 3),
      reason: 'Medical appointment',
      status: 'approved',
      reviewed_by: managers[0]._id,
      reviewed_at: new Date(),
    },
    {
      employee_id: employees[2]._id,
      leave_type: 'casual',
      start_date: new Date(today.getFullYear(), today.getMonth(), today.getDate() + 10),
      end_date: new Date(today.getFullYear(), today.getMonth(), today.getDate() + 10),
      reason: 'Personal work',
      status: 'pending',
    },
  ]);

  console.log('✅ Seeding complete!\n');
  console.log('📋 Login Credentials:');
  console.log('   Admin:    admin@shiftpro.com    / password123');
  console.log('   Manager:  sarah.chen@shiftpro.com / password123');
  console.log('   Manager:  james.wilson@shiftpro.com / password123');
  console.log('   Employee: emily.r@shiftpro.com  / password123');
  console.log('   Employee: michael.p@shiftpro.com / password123');

  process.exit(0);
};

seed().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
