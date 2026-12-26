const express = require('express');
const router = express.Router();
const {
  getAdminDashboard,
  getHODDashboard,
  getClassInchargeDashboard,
  getFacultyDashboard,
  getStudentDashboard,
  getPlacementDashboard
} = require('../controllers/dashboardController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/roleCheck');

router.get('/admin', protect, authorize('admin'), getAdminDashboard);
router.get('/hod', protect, authorize('hod', 'admin'), getHODDashboard);
router.get('/incharge', protect, authorize('class_incharge', 'hod', 'faculty', 'admin'), getClassInchargeDashboard);
router.get('/faculty', protect, authorize('faculty', 'class_incharge', 'hod', 'admin'), getFacultyDashboard);
router.get('/student', protect, authorize('student', 'admin'), getStudentDashboard);
router.get('/placement', protect, authorize('placement_officer', 'admin'), getPlacementDashboard);

module.exports = router;
