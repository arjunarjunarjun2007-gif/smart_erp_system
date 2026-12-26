const mongoose = require('mongoose');

const facultySchema = new mongoose.Schema({
  facultyId: {
    type: String,
    required: true,
    unique: true,
    uppercase: true,
    trim: true
  },
  hodId: {
    type: String,
    uppercase: true,
    trim: true,
    sparse: true,
    default: undefined
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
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
  designation: {
    type: String,
    enum: ['Professor', 'Associate Professor', 'Assistant Professor', 'Lecturer', 'Head of Department'],
    default: 'Assistant Professor'
  },
  qualification: {
    type: String,
    default: 'M.Tech / Ph.D'
  },
  experienceYears: {
    type: Number,
    default: 5
  },
  assignedSubjects: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject'
  }],
  joiningDate: {
    type: Date,
    default: Date.now
  },
  dob: {
    type: Date,
    default: null
  },
  avatar: {
    type: String,
    default: ''
  },
  active: {
    type: Boolean,
    default: true
  },
  isHOD: {
    type: Boolean,
    default: false
  },
  isClassIncharge: {
    type: Boolean,
    default: false
  },
  assignedClass: {
    year: { type: Number, default: 3 },
    semester: { type: Number, default: 5 },
    section: { type: String, default: 'A' },
    academicYear: { type: String, default: '2025-2026' },
    className: { type: String, default: '' }
  }
}, { timestamps: true });

const { createModelProxy } = require('../config/modelsRegistry');
module.exports = createModelProxy('Faculty', 'faculties', mongoose.model('Faculty', facultySchema));
