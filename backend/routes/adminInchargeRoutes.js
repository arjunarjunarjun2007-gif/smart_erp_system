const express = require('express');
const router = express.Router();
const {
  getClassIncharges,
  getClassInchargeById,
  createClassIncharge,
  updateClassIncharge,
  toggleInchargeStatus,
  resetInchargeCredentials,
  assignStudentsToClass,
  deleteClassIncharge
} = require('../controllers/adminInchargeController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/roleCheck');

router.use(protect);
router.use(authorize('admin'));

router.get('/', getClassIncharges);
router.get('/:id', getClassInchargeById);
router.post('/', createClassIncharge);
router.put('/:id', updateClassIncharge);
router.put('/:id/status', toggleInchargeStatus);
router.put('/:id/reset-credentials', resetInchargeCredentials);
router.put('/:id/assign-students', assignStudentsToClass);
router.delete('/:id', deleteClassIncharge);

module.exports = router;
