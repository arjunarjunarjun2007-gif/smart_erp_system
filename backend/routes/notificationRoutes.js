const express = require('express');
const router = express.Router();
const {
  getNotifications,
  markAsRead,
  markAllAsRead,
  createAnnouncement,
  updateNotification,
  updateNotificationStatus,
  deleteNotification
} = require('../controllers/notificationController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/roleCheck');

router.use(protect);

router.get('/', getNotifications);
router.put('/read-all', markAllAsRead);
router.put('/:id/read', markAsRead);
router.put('/:id/status', authorize('admin', 'fee_manager', 'hod', 'faculty', 'class_incharge', 'placement_officer'), updateNotificationStatus);
router.put('/:id', authorize('admin', 'fee_manager', 'hod', 'faculty', 'class_incharge', 'placement_officer'), updateNotification);
router.post('/', authorize('admin', 'fee_manager', 'hod', 'faculty', 'class_incharge', 'placement_officer'), createAnnouncement);
router.delete('/:id', authorize('admin', 'fee_manager', 'hod', 'faculty', 'class_incharge', 'placement_officer'), deleteNotification);

module.exports = router;
