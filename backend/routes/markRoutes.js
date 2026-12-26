const express = require('express');
const router = express.Router();
const {
  saveMark,
  bulkSaveMarks,
  getMarks,
  getStudentReportCard,
  getAcademicAnalytics
} = require('../controllers/markController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/roleCheck');

router.use(protect);

router.get('/analytics', authorize('admin', 'hod', 'class_incharge', 'faculty'), getAcademicAnalytics);
router.get('/', getMarks);
router.get('/student/:studentId', getStudentReportCard);
router.post('/', authorize('admin', 'faculty', 'class_incharge', 'hod'), saveMark);
router.post('/bulk', authorize('admin', 'faculty', 'class_incharge', 'hod'), bulkSaveMarks);

module.exports = router;
