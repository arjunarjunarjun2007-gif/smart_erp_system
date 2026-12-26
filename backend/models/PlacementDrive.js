const mongoose = require('mongoose');

const placementDriveSchema = new mongoose.Schema({
  company: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Company',
    required: true
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  jobRole: {
    type: String,
    required: true,
    trim: true
  },
  jobDescription: {
    type: String,
    required: true
  },
  salaryPackage: {
    type: Number, // In LPA (e.g. 12.5)
    required: true
  },
  stipendDuringInternship: {
    type: String,
    default: '₹35,000 / month'
  },
  jobLocation: {
    type: String,
    default: 'Bengaluru / Hyderabad / Pune'
  },
  eligibilityCriteria: {
    minCgpa: {
      type: Number,
      default: 7.0
    },
    maxArrears: {
      type: Number,
      default: 0
    },
    minAttendance: {
      type: Number,
      default: 75
    },
    allowedDepartments: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department'
    }],
    passingOutYear: {
      type: Number,
      default: 2026
    }
  },
  rounds: [{
    roundNumber: Number,
    roundName: String,
    description: String
  }],
  driveDate: {
    type: Date,
    required: true
  },
  visitDate: {
    type: Date
  },
  reportingTime: {
    type: String,
    default: '09:30 AM'
  },
  visitType: {
    type: String,
    enum: ['On-Campus', 'Virtual', 'Hybrid'],
    default: 'On-Campus'
  },
  visitDetails: {
    type: String,
    default: ''
  },
  applicationDeadline: {
    type: Date,
    required: true
  },
  venue: {
    type: String,
    default: 'Campus Placement Auditorium / Virtual (Google Meet)'
  },
  status: {
    type: String,
    enum: ['Upcoming', 'Ongoing', 'Completed', 'Cancelled'],
    default: 'Upcoming'
  },
  totalApplicants: {
    type: Number,
    default: 0
  },
  selectedCount: {
    type: Number,
    default: 0
  }
}, { timestamps: true });

const { createModelProxy } = require('../config/modelsRegistry');
module.exports = createModelProxy('PlacementDrive', 'placementdrives', mongoose.model('PlacementDrive', placementDriveSchema));
