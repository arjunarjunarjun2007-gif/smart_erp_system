const mongoose = require('mongoose');

const leaveRequestSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  department: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Department',
    required: true
  },
  year: {
    type: Number,
    default: 3
  },
  semester: {
    type: Number,
    default: 5
  },
  section: {
    type: String,
    default: 'A'
  },
  leaveType: {
    type: String,
    enum: ['Medical', 'Personal', 'Academic / OD', 'Family', 'Emergency'],
    default: 'Personal'
  },
  startDate: {
    type: Date,
    required: true
  },
  endDate: {
    type: Date,
    required: true
  },
  totalDays: {
    type: Number,
    default: 1,
    min: 1
  },
  reason: {
    type: String,
    required: true,
    trim: true
  },
  status: {
    type: String,
    enum: ['Pending', 'Approved', 'Rejected'],
    default: 'Pending'
  },
  reviewedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  reviewedByName: {
    type: String,
    default: ''
  },
  reviewedAt: {
    type: Date
  },
  reviewRemarks: {
    type: String,
    default: ''
  }
}, { timestamps: true });

const { createModelProxy } = require('../config/modelsRegistry');
module.exports = createModelProxy('LeaveRequest', 'leaverequests', mongoose.model('LeaveRequest', leaveRequestSchema));
