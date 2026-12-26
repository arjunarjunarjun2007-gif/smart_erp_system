const express = require('express');
const router = express.Router();
const {
  getDepartments,
  getDepartmentById,
  createDepartment,
  updateDepartment,
  assignMembersToDepartment,
  deleteDepartment
} = require('../controllers/departmentController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/roleCheck');

router.get('/', getDepartments);
router.get('/:id', getDepartmentById);
router.post('/', protect, authorize('admin'), createDepartment);
router.put('/:id/assign', protect, authorize('admin'), assignMembersToDepartment);
router.put('/:id', protect, authorize('admin'), updateDepartment);
router.delete('/:id', protect, authorize('admin'), deleteDepartment);

module.exports = router;
