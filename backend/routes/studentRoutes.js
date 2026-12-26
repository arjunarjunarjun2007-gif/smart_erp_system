const express = require('express');
const router = express.Router();
const {
  getStudents,
  getStudentById,
  createStudent,
  updateStudent,
  deleteStudent,
  exportStudents
} = require('../controllers/studentController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/roleCheck');

router.use(protect);

router.get('/export', authorize('admin', 'fee_manager', 'faculty', 'hod', 'class_incharge', 'placement_officer'), exportStudents);
router.get('/', authorize('admin', 'fee_manager', 'faculty', 'hod', 'class_incharge', 'placement_officer'), getStudents);
router.get('/:id', getStudentById); // Checked internally for student self-view
router.post('/', authorize('admin', 'hod'), createStudent);
router.put('/:id', updateStudent);
router.delete('/:id', authorize('admin', 'hod'), deleteStudent);

module.exports = router;
