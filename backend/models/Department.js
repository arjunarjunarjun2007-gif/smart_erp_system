const mongoose = require('mongoose');

const departmentSchema = new mongoose.Schema({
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
  description: {
    type: String,
    default: ''
  },
  hod: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Faculty'
  },
  totalIntake: {
    type: Number,
    default: 120
  },
  establishedYear: {
    type: Number,
    default: 2005
  },
  active: {
    type: Boolean,
    default: true
  }
}, { timestamps: true });

const { createModelProxy } = require('../config/modelsRegistry');
module.exports = createModelProxy('Department', 'departments', mongoose.model('Department', departmentSchema));
