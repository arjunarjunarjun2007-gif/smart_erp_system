const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema({
  studentId: {
    type: String,
    required: true,
    unique: true,
    uppercase: true,
    trim: true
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
  profilePhoto: {
    type: String,
    default: ''
  },
  dob: {
    type: Date,
    required: true
  },
  gender: {
    type: String,
    enum: ['Male', 'Female', 'Other'],
    default: 'Male'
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
  course: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: true
  },
  year: {
    type: Number,
    required: true,
    min: 1,
    max: 4,
    default: 3
  },
  semester: {
    type: Number,
    required: true,
    min: 1,
    max: 8,
    default: 5
  },
  section: {
    type: String,
    enum: ['A', 'B', 'C', 'D'],
    default: 'A'
  },
  admissionYear: {
    type: Number,
    required: true,
    default: 2023
  },
  bloodGroup: {
    type: String,
    default: 'O+'
  },
  admissionQuota: {
    type: String,
    enum: ['MQ', 'GQ', '7.5'],
    default: 'GQ'
  },
  isFeeExempted: {
    type: Boolean,
    default: false
  },
  isFirstGraduate: {
    type: Boolean,
    default: false
  },
  residenceType: {
    type: String,
    enum: ['Day Scholar', 'Hosteller'],
    default: 'Day Scholar'
  },
  busRouteNumber: {
    type: String,
    default: 'Route 12 (North Campus Express)'
  },
  hostelRoomNumber: {
    type: String,
    default: 'Block B - Room 304'
  },
  address: {
    street: { type: String, default: '' },
    city: { type: String, default: '' },
    state: { type: String, default: '' },
    pincode: { type: String, default: '' },
    country: { type: String, default: 'India' }
  },
  parentDetails: {
    fatherName: { type: String, default: '' },
    motherName: { type: String, default: '' },
    guardianName: { type: String, default: '' },
    phone: { type: String, default: '' },
    email: { type: String, default: '' },
    occupation: { type: String, default: '' },
    annualIncome: { type: Number, default: 500000 }
  },
  academicProfile: {
    cgpa: { type: Number, default: 8.0, min: 0, max: 10 },
    overallAttendance: { type: Number, default: 85, min: 0, max: 100 },
    arrears: { type: Number, default: 0 },
    technicalSkills: [{ type: String }],
    certificationsCount: { type: Number, default: 1 },
    projectsCount: { type: Number, default: 2 },
    internshipsCount: { type: Number, default: 0 },
    aptitudeScore: { type: Number, default: 75, min: 0, max: 100 },
    communicationScore: { type: Number, default: 80, min: 0, max: 100 },
    latestPerformanceCategory: {
      type: String,
      enum: ['Excellent', 'Good', 'Average', 'Needs Improvement'],
      default: 'Good'
    },
    latestPlacementReadiness: {
      type: String,
      enum: ['High readiness', 'Moderate readiness', 'Needs preparation'],
      default: 'Moderate readiness'
    }
  },
  status: {
    type: String,
    enum: ['Active', 'Graduated', 'Suspended', 'Discontinued'],
    default: 'Active'
  }
}, { timestamps: true });

// Virtual for formatted full address
studentSchema.virtual('fullAddress').get(function() {
  if (!this.address) return '';
  const { street, city, state, pincode } = this.address;
  return [street, city, state, pincode].filter(Boolean).join(', ');
});

const { createModelProxy } = require('../config/modelsRegistry');
module.exports = createModelProxy('Student', 'students', mongoose.model('Student', studentSchema));
