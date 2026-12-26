const express = require('express');
const router = express.Router();
const {
  getClassStudents,
  getStudent360Details,
  sendStudentAlert,
  enrollStudentInClass,
  updateClassStudent,
  sendStudentFeeReminder,
  getInchargeSubjects,
  markInchargeAttendance,
  saveInchargeMarks,
  getClassAttendanceAnalytics
} = require('../controllers/inchargeController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/roleCheck');

router.use(protect);
router.use(authorize('class_incharge', 'hod', 'faculty', 'admin'));

router.get('/attendance-analytics', authorize('class_incharge', 'hod', 'admin'), getClassAttendanceAnalytics);
router.get('/students', getClassStudents);
router.post('/students', enrollStudentInClass);
router.get('/student/:id', getStudent360Details);
router.put('/student/:id', updateClassStudent);
router.post('/notify', sendStudentAlert);
router.post('/fee-reminder', sendStudentFeeReminder);
router.get('/subjects', getInchargeSubjects);
router.post('/attendance', markInchargeAttendance);
router.post('/marks', saveInchargeMarks);

module.exports = router;
