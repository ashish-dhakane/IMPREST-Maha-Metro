const express = require('express');
const router = express.Router();
const {
  getNotifications,
  markAsRead,
  markAllAsRead,
  getUnreadCount,
  // createNotification,
} = require('../controllers/notificationController');
const { authenticateToken } = require('../middlewares/authMiddleware');

// All notification routes require authentication
router.use(authenticateToken);

router.get('/', getNotifications);
router.get('/unread-count', getUnreadCount);

router.put('/:id/read', markAsRead);
router.put('/read-all', markAllAsRead);
// router.post('/', createNotification);

module.exports = router;