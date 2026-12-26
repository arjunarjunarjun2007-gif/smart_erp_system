const mongoose = require('mongoose');

const aiPredictionSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: true
  },
  predictionType: {
    type: String,
    enum: ['performance', 'attendance_risk', 'placement_readiness'],
    required: true
  },
  result: {
    predictedCategory: { type: String, required: true },
    confidenceScore: { type: Number, default: 0.85 },
    score: { type: Number, default: 80 },
    riskLevel: { type: String, enum: ['Low', 'Moderate', 'High', 'Critical'], default: 'Low' },
    summary: { type: String, default: '' },
    strongAreas: [{ type: String }],
    improvementAreas: [{ type: String }],
    recommendations: [{ type: String }],
    breakdown: { type: mongoose.Schema.Types.Mixed, default: {} }
  },
  featuresUsed: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  modelVersion: {
    type: String,
    default: 'v1.2-rf'
  },
  generatedAt: {
    type: Date,
    default: Date.now
  }
}, { timestamps: true });

const { createModelProxy } = require('../config/modelsRegistry');
module.exports = createModelProxy('AIPrediction', 'aipredictions', mongoose.model('AIPrediction', aiPredictionSchema));
