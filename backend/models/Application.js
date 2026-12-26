const mongoose = require('mongoose');

const applicationSchema = new mongoose.Schema({
  drive: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'PlacementDrive',
    required: true
  },
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: true
  },
  appliedDate: {
    type: Date,
    default: Date.now
  },
  academicYear: {
    type: String,
    default: '2025-2026'
  },
  status: {
    type: String,
    enum: ['Applied', 'Shortlisted', 'Aptitude Cleared', 'Technical Interview', 'HR Interview', 'Selected', 'Rejected'],
    default: 'Applied'
  },
  currentRound: {
    type: String,
    default: 'Online Assessment'
  },
  interviewFeedback: {
    type: String,
    default: ''
  },
  offerLetterUrl: {
    type: String,
    default: ''
  },
  offeredPackage: {
    type: Number
  }
}, { timestamps: true });

// Prevent duplicate application per student per drive
applicationSchema.index({ drive: 1, student: 1 }, { unique: true });

const { createModelProxy } = require('../config/modelsRegistry');
module.exports = createModelProxy('Application', 'applications', mongoose.model('Application', applicationSchema));
