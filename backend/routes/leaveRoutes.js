const express = require('express');
const router = express.Router();
const {
  getLeaveRequests,
  createLeaveRequest,
  updateLeaveStatus
} = require('../controllers/leaveController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/roleCheck');

router.use(protect);

router.get('/', authorize('admin', 'hod', 'class_incharge', 'student'), getLeaveRequests);
router.post('/', authorize('student'), createLeaveRequest);
router.put('/:id/status', authorize('admin', 'hod', 'class_incharge'), updateLeaveStatus);

module.exports = router;
