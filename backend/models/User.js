const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true
  },
  password: {
    type: String,
    required: true,
    minlength: 6,
    select: false
  },
  role: {
    type: String,
    required: true,
    enum: ['admin', 'hod', 'class_incharge', 'faculty', 'student', 'placement_officer', 'fee_manager'],
    default: 'student'
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  avatar: {
    type: String,
    default: ''
  },
  phone: {
    type: String,
    trim: true,
    default: ''
  },
  designation: {
    type: String,
    trim: true,
    default: ''
  },
  department: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Department'
  },
  assignedClass: {
    year: { type: Number, default: 3 },
    semester: { type: Number, default: 5 },
    section: { type: String, default: 'A' },
    academicYear: { type: String, default: '2025-2026' },
    className: { type: String, default: '' },
    department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department' }
  },
  isCustomCredentials: {
    type: Boolean,
    default: false
  },
  studentProfile: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student'
  },
  facultyProfile: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Faculty'
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'suspended'],
    default: 'active'
  },
  lastLogin: {
    type: Date
  }
}, { timestamps: true });

// Pre-save password hashing
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Match password method
userSchema.methods.matchPassword = async function(enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

const { createModelProxy } = require('../config/modelsRegistry');
module.exports = createModelProxy('User', 'users', mongoose.model('User', userSchema));
