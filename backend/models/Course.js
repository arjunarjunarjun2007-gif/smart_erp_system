const mongoose = require('mongoose');

const courseSchema = new mongoose.Schema({
  code: {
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
  department: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Department',
    required: true
  },
  degreeType: {
    type: String,
    enum: ['B.Tech', 'B.E.', 'M.Tech', 'MBA', 'MCA', 'B.Sc', 'M.Sc'],
    default: 'B.Tech'
  },
  durationYears: {
    type: Number,
    default: 4
  },
  totalSemesters: {
    type: Number,
    default: 8
  },
  active: {
    type: Boolean,
    default: true
  }
}, { timestamps: true });

const { createModelProxy } = require('../config/modelsRegistry');
module.exports = createModelProxy('Course', 'courses', mongoose.model('Course', courseSchema));
