const pool = require('../config/database');

class NotificationRepository {
  // Create notification
   
  async create(user_id, title, message, type, reference_id) {
     console.log('Notification values:', {
    user_id,
    title,
    message,
    type,
    reference_id
  });
  const query = `
    INSERT INTO notifications (
      user_id,
      title,
      message,
      type,
      reference_id,
      is_read,
      created_at
    )
    VALUES ($1, $2, $3, $4, $5, false, NOW())
    RETURNING *
  `;

  const values = [
    user_id,
    title,
    message,
    type,
    reference_id
  ];

  const result = await pool.query(query, values);
  return result.rows[0];
}

  // Get notifications for user
  async findByUserId(userId, limit = 50) {
    const query = `
      SELECT * FROM notifications
      WHERE user_id = $1
      ORDER BY created_at DESC
      LIMIT $2
    `;
    const result = await pool.query(query, [userId, limit]);
    return result.rows;
  }

  // Mark notification as read
  async markAsRead(notificationId, userId) {
    const query = `
      UPDATE notifications
      SET is_read = true, read_at = NOW()
      WHERE notification_id = $1 
        AND user_id = $2
        AND is_read = false
      RETURNING *
    `;

    const result = await pool.query(query, [notificationId, userId]);

    // If no rows returned → it was already read
    return result.rows[0] || null;
  }

  // Get unread count for user
  async getUnreadCount(userId) {
    const query = `
      SELECT COUNT(*) as unread_count
      FROM notifications
      WHERE user_id = $1 AND is_read = false
    `;
    const result = await pool.query(query, [userId]);
    return parseInt(result.rows[0].unread_count);
  }

  // Mark all notifications as read for user
  async markAllAsRead(userId) {
    const query = `
      UPDATE notifications
      SET is_read = true, read_at = NOW()
      WHERE user_id = $1 AND is_read = false
      RETURNING *
    `;
    const result = await pool.query(query, [userId]);
    return result.rows;
  }
}

module.exports = new NotificationRepository();