const express = require('express');
const router = express.Router();
const {
  getFees,
  getFeeById,
  createFee,
  updateFee,
  recordPayment,
  getPayments,
  downloadReceiptPdf,
  exportFees,
  sendFeeReminder,
  getFeeOfficers,
  createFeeOfficer,
  updateFeeOfficer
} = require('../controllers/feeController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/roleCheck');

router.use(protect);

// Dedicated Fees Portal Officer Login ID management (Admin only)
router.get('/officers', authorize('admin'), getFeeOfficers);
router.post('/officers', authorize('admin'), createFeeOfficer);
router.put('/officers/:id', authorize('admin'), updateFeeOfficer);

router.get('/', authorize('admin', 'fee_manager', 'hod', 'class_incharge', 'student'), getFees);
router.get('/my-fees', authorize('student'), getFees);
router.get('/export', authorize('admin', 'fee_manager', 'hod', 'class_incharge', 'student'), exportFees);
router.get('/payments', authorize('admin', 'fee_manager', 'hod', 'class_incharge', 'student'), getPayments);
router.get('/receipt/:id', authorize('admin', 'fee_manager', 'hod', 'class_incharge', 'student'), downloadReceiptPdf);
router.get('/:id', authorize('admin', 'fee_manager', 'hod', 'class_incharge', 'student'), getFeeById);
router.post('/pay', authorize('admin', 'fee_manager', 'student'), recordPayment);
router.post('/', authorize('admin', 'fee_manager'), createFee);
router.put('/:id', authorize('admin', 'fee_manager'), updateFee);
router.post('/:id/remind', authorize('admin', 'fee_manager', 'hod'), sendFeeReminder);

module.exports = router;
