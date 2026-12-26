const mongoose = require('mongoose');

const markSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: true
  },
  subject: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject',
    required: true
  },
  semester: {
    type: Number,
    required: true
  },
  academicYear: {
    type: String,
    default: '2025-2026'
  },
  examType: {
    type: String,
    enum: ['Internal Assessment 1', 'Internal Assessment 2', 'Assignment', 'Model Exam', 'Semester End Exam'],
    required: true
  },
  maxMarks: {
    type: Number,
    required: true,
    default: 100
  },
  marksObtained: {
    type: Number,
    required: true
  },
  percentage: {
    type: Number,
    default: 0
  },
  grade: {
    type: String,
    enum: ['O', 'A+', 'A', 'B+', 'B', 'C', 'P', 'F'],
    default: 'A'
  },
  evaluatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Faculty'
  },
  examDate: {
    type: Date,
    default: Date.now
  },
  remarks: {
    type: String,
    default: ''
  }
}, { timestamps: true });

// Auto calculate percentage and grade
markSchema.pre('save', function(next) {
  if (this.maxMarks > 0) {
    this.percentage = parseFloat(((this.marksObtained / this.maxMarks) * 100).toFixed(2));
    const pct = this.percentage;
    if (pct >= 90) this.grade = 'O';
    else if (pct >= 80) this.grade = 'A+';
    else if (pct >= 70) this.grade = 'A';
    else if (pct >= 60) this.grade = 'B+';
    else if (pct >= 50) this.grade = 'B';
    else if (pct >= 45) this.grade = 'C';
    else if (pct >= 40) this.grade = 'P';
    else this.grade = 'F';
  }
  next();
});

const { createModelProxy } = require('../config/modelsRegistry');
module.exports = createModelProxy('Mark', 'marks', mongoose.model('Mark', markSchema));
