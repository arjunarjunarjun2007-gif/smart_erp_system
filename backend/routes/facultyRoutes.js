const express = require('express');
const router = express.Router();
const {
  getFaculty,
  getFacultyById,
  createFaculty,
  updateFaculty,
  deleteFaculty
} = require('../controllers/facultyController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/roleCheck');

router.use(protect);

router.get('/', getFaculty);
router.get('/:id', getFacultyById);
router.post('/', authorize('admin', 'hod'), createFaculty);
router.put('/:id', updateFaculty);
router.delete('/:id', authorize('admin', 'hod'), deleteFaculty);

module.exports = router;
