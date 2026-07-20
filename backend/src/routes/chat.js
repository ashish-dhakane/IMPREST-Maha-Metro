const express = require('express');
const router = express.Router();
const { getChatHistory, getUnreadCounts, markAsRead } = require('../controllers/chatController');
const { authenticateToken } = require('../middlewares/authMiddleware');

router.get('/history/:partnerId', authenticateToken, getChatHistory);
router.get('/unread', authenticateToken, getUnreadCounts);
router.post('/read', authenticateToken, markAsRead);

module.exports = router;
