const express = require('express');
const router = express.Router();
const {
  sendMessage,
  getChatHistory,
  clearChatHistory,
  getRoleInsights
} = require('../controllers/chatbotController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/roleCheck');

const ALL_CHAT_ROLES = ['student', 'hod', 'class_incharge', 'faculty', 'placement_officer', 'fee_manager', 'admin'];

router.use(protect);

router.get('/insights', authorize(...ALL_CHAT_ROLES), getRoleInsights);
router.post('/message', authorize(...ALL_CHAT_ROLES), sendMessage);
router.get('/history', authorize(...ALL_CHAT_ROLES), getChatHistory);
router.delete('/history', authorize(...ALL_CHAT_ROLES), clearChatHistory);

module.exports = router;
