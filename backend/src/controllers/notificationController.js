// const notificationService = require('../services/notificationService');
// const { asyncHandler } = require('../middlewares/errorHandler');

// const successResponse = (data, message = '') => ({ success: true, data, message });

// const getNotifications = asyncHandler(async (req, res) => {
//   const userId = req.user.userId;
//   const notifications = await notificationService.getUserNotifications(userId);

//   res.json(successResponse(notifications, 'Notifications retrieved successfully'));
// });

// const markAsRead = asyncHandler(async (req, res) => {
//   const { notificationId } = req.params;
//   const userId = req.user.userId;

//   const notification = await notificationService.markAsRead(notificationId, userId);

//   res.json(successResponse(notification, 'Notification marked as read'));
// });

// const getUnreadCount = asyncHandler(async (req, res) => {
//   const userId = req.user.userId;
//   const count = await notificationService.getUnreadCount(userId);

//   res.json(successResponse({ unreadCount: count }, 'Unread count retrieved successfully'));
// });

// const markAllAsRead = asyncHandler(async (req, res) => {
//   const userId = req.user.userId;

//   const notifications = await notificationService.markAllAsRead(userId);

//   res.json(successResponse(notifications, 'All notifications marked as read'));
// });

// module.exports = {
//   getNotifications,
//   markAsRead,
//   markAllAsRead,
//   getUnreadCount,
//   createNotification,
// };

const notificationService = require('../services/notificationService');
const { asyncHandler } = require('../middlewares/errorHandler');

const successResponse = (data, message = '') => ({ success: true, data, message });

const getNotifications = asyncHandler(async (req, res) => {
  const userId = req.user.userId;
  const notifications = await notificationService.getUserNotifications(userId);

  res.json(successResponse(notifications, 'Notifications retrieved successfully'));
});

const markAsRead = asyncHandler(async (req, res) => {
  const { id } = req.params; // ✅ FIXED
  const userId = req.user.userId;

  const notification = await notificationService.markAsRead(id, userId);

  res.json(successResponse(notification, 'Notification marked as read'));
});

const getUnreadCount = asyncHandler(async (req, res) => {
  const userId = req.user.userId;
  const count = await notificationService.getUnreadCount(userId);

  res.json(successResponse({ unreadCount: count }, 'Unread count retrieved successfully'));
});

const markAllAsRead = asyncHandler(async (req, res) => {
  const userId = req.user.userId;

  const notifications = await notificationService.markAllAsRead(userId);

  res.json(successResponse(notifications, 'All notifications marked as read'));
});

module.exports = {
  getNotifications,
  markAsRead,
  markAllAsRead,
  getUnreadCount
};