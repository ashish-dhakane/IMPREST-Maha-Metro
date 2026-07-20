const notificationService = require('../services/notificationService');
const logger = require('../utils/logger');

class NotificationSocket {
  constructor(io) {
    this.io = io;
    this.setupSocketHandlers();
  }

  setupSocketHandlers() {
    this.io.on('connection', (socket) => {
      logger.info(`User connected: ${socket.id}`);

      // Join user-specific room
      socket.on('join', (userId) => {
        socket.join(`user_${userId}`);
        logger.info(`User ${userId} joined room`);
      });

      // Handle disconnect
      socket.on('disconnect', () => {
        logger.info(`User disconnected: ${socket.id}`);
      });

      // Handle real-time chat with manager
      socket.on('send_message', async (messageData) => {
        try {
          const { senderId, receiverId, messageText } = messageData;
          if (!senderId || !receiverId || !messageText) return;

          const pool = require('../config/database');
          const insertQuery = `
            INSERT INTO messages (sender_id, receiver_id, message_text, created_at)
            VALUES ($1, $2, $3, NOW())
            RETURNING message_id AS "messageId", sender_id AS "senderId", receiver_id AS "receiverId", message_text AS "messageText", is_read AS "isRead", created_at AS "createdAt"
          `;
          const result = await pool.query(insertQuery, [senderId, receiverId, messageText]);
          const message = result.rows[0];

          // Fetch sender name
          const senderResult = await pool.query('SELECT user_name FROM users WHERE user_id=$1', [senderId]);
          message.senderName = senderResult.rows[0]?.user_name || 'User';

          // Send to receiver
          this.io.to(`user_${receiverId}`).emit('receive_message', message);
          // Send back to sender for confirmation
          this.io.to(`user_${senderId}`).emit('receive_message', message);

          // Get updated unread count for receiver from this sender
          const unreadQuery = `
            SELECT COUNT(*)::integer AS "count"
            FROM messages
            WHERE receiver_id = $1 AND sender_id = $2 AND is_read = false
          `;
          const unreadResult = await pool.query(unreadQuery, [receiverId, senderId]);
          const unreadCount = unreadResult.rows[0]?.count || 0;

          // Emit real-time unread update to receiver
          this.io.to(`user_${receiverId}`).emit('unread_count_update', {
            senderId,
            unreadCount
          });
        } catch (error) {
          logger.error('Socket send_message error:', error.message);
        }
      });

      // Handle custom events (example)
      socket.on('request_notifications', async (userId) => {
        try {
          const notifications = await notificationService.getUserNotifications(userId);
          socket.emit('notifications', notifications);
        } catch (error) {
          logger.error('Socket notification fetch error:', error.message);
          socket.emit('error', { message: 'Failed to fetch notifications' });
        }
      });
    });
  }

  // Send notification to specific user
  async sendToUser(userId, event, data) {
    try {
      this.io.to(`user_${userId}`).emit(event, data);
      logger.info(`Notification sent to user ${userId}: ${event}`);
    } catch (error) {
      logger.error('Send to user error:', error.message);
    }
  }

  // Broadcast to all connected users
  broadcast(event, data) {
    try {
      this.io.emit(event, data);
      logger.info(`Broadcast sent: ${event}`);
    } catch (error) {
      logger.error('Broadcast error:', error.message);
    }
  }

  // Send notification on login
  async notifyLogin(userId, userData) {
    await this.sendToUser(userId, 'login_success', {
      message: `Welcome back, ${userData.firstName}!`,
      timestamp: new Date(),
    });
  }

  // Send notification on new record creation
  async notifyNewRecord(userId, recordType, recordData) {
    await this.sendToUser(userId, 'new_record', {
      type: recordType,
      data: recordData,
      message: `New ${recordType} created`,
      timestamp: new Date(),
    });
  }

  // Send notification on status update
  async notifyStatusUpdate(userId, recordType, oldStatus, newStatus, recordData) {
    await this.sendToUser(userId, 'status_update', {
      type: recordType,
      oldStatus,
      newStatus,
      data: recordData,
      message: `${recordType} status changed from ${oldStatus} to ${newStatus}`,
      timestamp: new Date(),
    });
  }
}

module.exports = NotificationSocket;