const express = require('express');
const router = express.Router();
const {
  predictPerformance,
  predictPlacementReadiness,
  getAttendanceAnalytics
} = require('../controllers/aiController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/roleCheck');

router.use(protect);

// Allow both GET and POST with /performance or /predict/performance
router.route('/performance/:studentId').get(predictPerformance).post(predictPerformance);
router.route('/placement/:studentId').get(predictPlacementReadiness).post(predictPlacementReadiness);
router.route('/predict/performance/:studentId').get(predictPerformance).post(predictPerformance);
router.route('/predict/placement/:studentId').get(predictPlacementReadiness).post(predictPlacementReadiness);

router.get('/attendance-analytics', authorize('admin', 'hod', 'class_incharge', 'faculty'), getAttendanceAnalytics);

module.exports = router;
