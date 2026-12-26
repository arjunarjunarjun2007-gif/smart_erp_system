const mongoose = require('mongoose');

const chatMessageSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student'
  },
  sender: {
    type: String,
    enum: ['user', 'ai', 'system'],
    required: true
  },
  text: {
    type: String,
    required: true
  },
  intent: {
    type: String,
    enum: ['attendance', 'timetable', 'fees', 'marks', 'exams', 'placements', 'profile', 'advice', 'general', 'unknown'],
    default: 'general'
  },
  suggestedActions: [{
    label: String,
    query: String
  }],
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  }
}, { timestamps: true });

const { createModelProxy } = require('../config/modelsRegistry');
module.exports = createModelProxy('ChatMessage', 'chatmessages', mongoose.model('ChatMessage', chatMessageSchema));
