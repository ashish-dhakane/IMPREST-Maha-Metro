const notificationRepository = require('../repositories/notificationRepository');
const logger = require('../utils/logger');

class NotificationService {
  // async createNotification(userId, title, message, type = 'info', referenceId = null) {
  //   try {
  //     const notification = await notificationRepository.create({
  //       user_id: userId,
  //       title,
  //       message,
  //       reference_id: referenceId,
  //       type,
  //       is_read: false,
  //     });

  //     logger.info(`Notification created for user ${userId}: ${title}`);

  //     return notification;
  //   } catch (error) {
  //     logger.error('Create notification error:', error.message);
  //     throw error;
  //   }
  // }
async createNotification(userId, title, message, type, referenceId) {
  return await notificationRepository.create(
    userId,
    title,
    message,
    type,
    referenceId
  );
}
  async getUserNotifications(userId) {
    try {
      return await notificationRepository.findByUserId(userId);
    } catch (error) {
      logger.error('Get notifications error:', error.message);
      throw error;
    }
  }

  async markAsRead(notificationId, userId) {
    try {
      const notification = await notificationRepository.markAsRead(notificationId, userId);
      if (!notification) {
        throw new Error('Notification not found');
      }

      logger.info(`Notification marked as read: ${notificationId}`);

      return notification;
    } catch (error) {
      logger.error('Mark as read error:', error.message);
      throw error;
    }
  }

  async markAllAsRead(userId) {
    try {
      const notifications = await notificationRepository.markAllAsRead(userId);
      logger.info(`Marked ${notifications.length} notifications as read for user ${userId}`);
      return notifications;
    } catch (error) {
      logger.error('Mark all as read error:', error.message);
      throw error;
    }
  }

  // Broadcast notification to all users (for system-wide announcements)
  async broadcastNotification(title, message, type = 'info', excludeUserId = null) {
    try {
      // This would need to be implemented based on your user table
      // For now, this is a placeholder
      logger.info(`Broadcast notification: ${title}`);
      // Implementation depends on how you want to broadcast
    } catch (error) {
      logger.error('Broadcast notification error:', error.message);
      throw error;
    }
  }

  // Clean up old notifications
  async cleanupOldNotifications(daysOld = 30) {
    try {
      const deletedCount = await notificationRepository.deleteOldNotifications(daysOld);
      logger.info(`Cleaned up ${deletedCount} old notifications`);
      return deletedCount;
    } catch (error) {
      logger.error('Cleanup notifications error:', error.message);
      throw error;
    }
  }
}

module.exports = new NotificationService();