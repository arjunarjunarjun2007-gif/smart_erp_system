const mongoose = require('mongoose');

const timeSlotSchema = new mongoose.Schema({
  periodNumber: {
    type: Number,
    required: true
  },
  startTime: {
    type: String,
    required: true // e.g. "09:00 AM"
  },
  endTime: {
    type: String,
    required: true // e.g. "09:50 AM"
  },
  subject: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject',
    required: true
  },
  faculty: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Faculty'
  },
  classroom: {
    type: String,
    default: 'Room 301'
  },
  type: {
    type: String,
    enum: ['Lecture', 'Lab', 'Tutorial', 'Seminar', 'Break'],
    default: 'Lecture'
  }
}, { _id: true });

const timetableSchema = new mongoose.Schema({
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
  day: {
    type: String,
    enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    required: true
  },
  academicYear: {
    type: String,
    default: '2025-2026'
  },
  slots: [timeSlotSchema]
}, { timestamps: true });

// Ensure unique timetable per dept, course, sem, sec, day
timetableSchema.index({ department: 1, course: 1, semester: 1, section: 1, day: 1 }, { unique: true });

const { createModelProxy } = require('../config/modelsRegistry');
module.exports = createModelProxy('Timetable', 'timetables', mongoose.model('Timetable', timetableSchema));
