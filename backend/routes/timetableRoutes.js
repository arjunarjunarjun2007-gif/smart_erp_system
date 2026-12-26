const express = require('express');
const router = express.Router();
const {
  getTimetable,
  getStudentWeeklyTimetable,
  getFacultyWeeklyTimetable,
  saveTimetable,
  deleteTimetable
} = require('../controllers/timetableController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/roleCheck');

router.use(protect);

router.get('/', getTimetable);
router.get('/student', getStudentWeeklyTimetable);
router.get('/faculty', getFacultyWeeklyTimetable);
router.post('/', authorize('admin', 'hod', 'class_incharge', 'faculty'), saveTimetable);
router.delete('/:id', authorize('admin', 'hod', 'class_incharge', 'faculty'), deleteTimetable);

module.exports = router;
