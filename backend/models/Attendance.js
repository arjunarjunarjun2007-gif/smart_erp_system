const mongoose = require('mongoose');

const attendanceRecordSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: true
  },
  status: {
    type: String,
    enum: ['Present', 'Absent', 'Late', 'Excused', 'On Duty'],
    required: true,
    default: 'Present'
  },
  remarks: {
    type: String,
    default: ''
  }
}, { _id: true });

const attendanceSchema = new mongoose.Schema({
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
  semester: {
    type: Number,
    required: true
  },
  section: {
    type: String,
    required: true,
    default: 'A'
  },
  subject: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject',
    required: true
  },
  faculty: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Faculty',
    required: true
  },
  date: {
    type: Date,
    required: true
  },
  periodNumber: {
    type: Number,
    default: 1
  },
  timeSlot: {
    type: String,
    default: '09:30 AM - 10:20 AM'
  },
  topicCovered: {
    type: String,
    default: ''
  },
  records: [attendanceRecordSchema],
  totalStudents: {
    type: Number,
    default: 0
  },
  presentCount: {
    type: Number,
    default: 0
  },
  absentCount: {
    type: Number,
    default: 0
  }
}, { timestamps: true });

// Pre-save to calculate counts
attendanceSchema.pre('save', function(next) {
  if (this.records && this.records.length > 0) {
    this.totalStudents = this.records.length;
    this.presentCount = this.records.filter(r => r.status === 'Present' || r.status === 'Late').length;
    this.absentCount = this.records.filter(r => r.status === 'Absent').length;
  }
  next();
});

const { createModelProxy } = require('../config/modelsRegistry');
module.exports = createModelProxy('Attendance', 'attendances', mongoose.model('Attendance', attendanceSchema));
