const mongoose = require('mongoose');

const classInchargeSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  faculty: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Faculty'
  },
  employeeId: {
    type: String,
    required: true,
    unique: true,
    uppercase: true,
    trim: true
  },
  loginId: {
    type: String,
    required: true,
    unique: true,
    uppercase: true,
    trim: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  phone: {
    type: String,
    required: true,
    trim: true
  },
  department: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Department',
    required: true
  },
  academicYear: {
    type: String,
    required: true,
    default: '2025-2026',
    trim: true
  },
  year: {
    type: Number,
    min: 1,
    max: 4,
    default: 3
  },
  semester: {
    type: Number,
    min: 1,
    max: 8,
    required: true,
    default: 5
  },
  className: {
    type: String,
    required: true,
    trim: true,
    default: 'Year 3 Class'
  },
  section: {
    type: String,
    enum: ['A', 'B', 'C', 'D'],
    default: 'A',
    uppercase: true
  },
  assignedStudents: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student'
  }],
  accountStatus: {
    type: String,
    enum: ['Active', 'Inactive'],
    default: 'Active'
  },
  credentialsUpdatedAt: {
    type: Date,
    default: Date.now
  }
}, { timestamps: true });

const { createModelProxy } = require('../config/modelsRegistry');
module.exports = createModelProxy('ClassIncharge', 'classincharges', mongoose.model('ClassIncharge', classInchargeSchema));
