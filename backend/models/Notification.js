const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  message: {
    type: String,
    required: true,
    trim: true
  },
  category: {
    type: String,
    enum: ['attendance', 'fee', 'exam', 'timetable', 'placement', 'general', 'ai_alert'],
    default: 'general'
  },
  targetRole: {
    type: String,
    enum: ['all', 'admin', 'hod', 'class_incharge', 'faculty', 'student', 'placement_officer', 'fee_manager'],
    default: 'all'
  },
  targetRoles: [{
    type: String,
    enum: ['all', 'admin', 'hod', 'class_incharge', 'faculty', 'student', 'placement_officer', 'fee_manager']
  }],
  targetDepartment: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Department',
    default: null
  },
  announcementDate: {
    type: Date,
    default: Date.now
  },
  startDate: {
    type: Date,
    default: null
  },
  expiryDate: {
    type: Date,
    default: null
  },
  status: {
    type: String,
    enum: ['Draft', 'Scheduled', 'Active', 'Closed', 'Expired', 'Archived'],
    default: 'Active'
  },
  recipientUser: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  recipientStudent: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student'
  },
  link: {
    type: String,
    default: ''
  },
  priority: {
    type: String,
    enum: ['Low', 'Normal', 'High', 'Urgent'],
    default: 'Normal'
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  isRead: {
    type: Boolean,
    default: false
  },
  readBy: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }]
}, { timestamps: true });

const { createModelProxy } = require('../config/modelsRegistry');
module.exports = createModelProxy('Notification', 'notifications', mongoose.model('Notification', notificationSchema));
