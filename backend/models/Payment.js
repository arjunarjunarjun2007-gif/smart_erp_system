const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: true
  },
  fee: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Fee',
    required: true
  },
  amount: {
    type: Number,
    required: true,
    min: 1
  },
  paymentDate: {
    type: Date,
    default: Date.now
  },
  paymentMethod: {
    type: String,
    enum: ['Online (UPI)', 'Credit/Debit Card', 'Net Banking', 'Demand Draft', 'Cash'],
    default: 'Online (UPI)'
  },
  transactionId: {
    type: String,
    required: true,
    unique: true
  },
  receiptNo: {
    type: String,
    required: true,
    unique: true
  },
  billNo: {
    type: String,
    uppercase: true,
    trim: true,
    default: ''
  },
  status: {
    type: String,
    enum: ['Success', 'Pending', 'Failed'],
    default: 'Success'
  },
  recordedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  recordedByName: {
    type: String,
    default: ''
  },
  recordedByRole: {
    type: String,
    default: ''
  },
  notes: {
    type: String,
    default: ''
  }
}, { timestamps: true });

const { createModelProxy } = require('../config/modelsRegistry');
module.exports = createModelProxy('Payment', 'payments', mongoose.model('Payment', paymentSchema));
