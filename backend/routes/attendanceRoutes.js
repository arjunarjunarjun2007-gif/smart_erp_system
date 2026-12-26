const express = require('express');
const router = express.Router();
const {
  markAttendance,
  getAttendance,
  getStudentAttendance,
  getAttendanceAnalyticsSummary
} = require('../controllers/attendanceController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/roleCheck');

router.use(protect);

router.get('/analytics', authorize('admin', 'hod', 'faculty', 'class_incharge'), getAttendanceAnalyticsSummary);
router.post('/', authorize('admin', 'faculty', 'class_incharge', 'hod'), markAttendance);
router.get('/', getAttendance);
router.get('/student/:studentId', getStudentAttendance);

module.exports = router;
