const mongoose = require('mongoose');
const { generateBillNo } = require('../utils/feeRules');

const feeSchema = new mongoose.Schema({
  billNo: {
    type: String,
    uppercase: true,
    trim: true,
    default: ''
  },
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    required: true
  },
  registerNumber: {
    type: String,
    uppercase: true,
    trim: true,
    default: ''
  },
  department: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Department'
  },
  year: {
    type: Number,
    min: 1,
    max: 4
  },
  feeCategory: {
    type: String,
    enum: ['Tuition fee', 'Bus fee', 'Hostel fee', 'Placement fee', 'Semester exam fee', 'Examination fee', 'Transport fee', 'Other fees'],
    required: true
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  academicYear: {
    type: String,
    required: true,
    default: '2025-2026'
  },
  semester: {
    type: Number,
    required: true
  },
  totalAmount: {
    type: Number,
    required: true,
    min: 0
  },
  originalAmount: {
    type: Number,
    min: 0
  },
  concessionAmount: {
    type: Number,
    default: 0,
    min: 0
  },
  concessionLabel: {
    type: String,
    default: ''
  },
  paidAmount: {
    type: Number,
    default: 0,
    min: 0
  },
  pendingAmount: {
    type: Number,
    default: 0,
    min: 0
  },
  dueDate: {
    type: Date,
    required: true
  },
  status: {
    type: String,
    enum: ['Paid', 'Partially Paid', 'Partial', 'Pending', 'Overdue'],
    default: 'Pending'
  },
  paymentHistory: [{
    payment: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment' },
    billNo: { type: String, default: '' },
    receiptNo: { type: String, default: '' },
    transactionId: { type: String, default: '' },
    amount: { type: Number, default: 0 },
    paymentMethod: { type: String, default: 'Online (UPI)' },
    paymentDate: { type: Date, default: Date.now },
    recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    notes: { type: String, default: '' }
  }],
  fineAmount: {
    type: Number,
    default: 0
  },
  isWaived: {
    type: Boolean,
    default: false
  },
  waiverReason: {
    type: String,
    default: ''
  },
  remarks: {
    type: String,
    default: ''
  },
  lastReminderSentAt: {
    type: Date
  }
}, { timestamps: true });

// Auto calculate billNo, pendingAmount and status
feeSchema.pre('save', function(next) {
  if (!this.billNo) {
    this.billNo = generateBillNo();
  }
  this.pendingAmount = Math.max(0, this.totalAmount - this.paidAmount);
  if (this.pendingAmount === 0) {
    this.status = 'Paid';
  } else if (this.paidAmount > 0 && this.pendingAmount > 0) {
    this.status = 'Partially Paid';
  } else {
    if (this.dueDate && new Date() > new Date(this.dueDate)) {
      this.status = 'Overdue';
    } else {
      this.status = 'Pending';
    }
  }
  next();
});

const { createModelProxy } = require('../config/modelsRegistry');
module.exports = createModelProxy('Fee', 'fees', mongoose.model('Fee', feeSchema));
