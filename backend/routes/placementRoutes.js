const express = require('express');
const router = express.Router();
const {
  getDrives,
  getDriveById,
  createDrive,
  updateDrive,
  getEligibleStudentsForDrive,
  applyForDrive,
  applyToAllDrives,
  updateApplicationStatus,
  getMyApplications,
  getPlacementOverview,
  getPlacementRecords
} = require('../controllers/placementController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/roleCheck');

router.use(protect);

router.get('/overview', authorize('placement_officer', 'admin', 'hod', 'class_incharge'), getPlacementOverview);
router.get('/records', authorize('placement_officer', 'admin', 'hod', 'class_incharge'), getPlacementRecords);

router.get('/drives', getDrives);
router.get('/drives/:id', getDriveById);
router.post('/drives', authorize('placement_officer', 'admin'), createDrive);
router.put('/drives/:id', authorize('placement_officer', 'admin'), updateDrive);
router.get('/drives/:id/eligible-students', authorize('placement_officer', 'admin'), getEligibleStudentsForDrive);

router.post('/apply', authorize('student'), applyForDrive);
router.post('/apply-all', authorize('student'), applyToAllDrives);
router.get('/my-applications', authorize('student'), getMyApplications);
router.put('/applications/:id', authorize('placement_officer', 'admin'), updateApplicationStatus);

module.exports = router;
