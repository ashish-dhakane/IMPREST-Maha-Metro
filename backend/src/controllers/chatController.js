const pool = require('../config/database');
const { asyncHandler } = require('../middlewares/errorHandler');

const successResponse = (data, message = '') => ({ success: true, data, message });

// Get chat history with a specific partner
const getChatHistory = asyncHandler(async (req, res) => {
  const userId = req.user.userId;
  const { partnerId } = req.params;

  if (!partnerId) {
    return res.status(400).json({ success: false, message: 'Partner ID is required' });
  }

  const query = `
    SELECT 
      m.message_id AS "messageId",
      m.sender_id AS "senderId",
      m.receiver_id AS "receiverId",
      m.message_text AS "messageText",
      m.is_read AS "isRead",
      m.created_at AS "createdAt",
      s.user_name AS "senderName",
      r.user_name AS "receiverName"
    FROM messages m
    JOIN users s ON m.sender_id = s.user_id
    JOIN users r ON m.receiver_id = r.user_id
    WHERE (m.sender_id = $1 AND m.receiver_id = $2)
       OR (m.sender_id = $2 AND m.receiver_id = $1)
    ORDER BY m.created_at ASC
  `;

  const result = await pool.query(query, [userId, partnerId]);

  res.json(successResponse(result.rows, 'Chat history retrieved'));
});

// Get all unread message counts grouped by sender
const getUnreadCounts = asyncHandler(async (req, res) => {
  const userId = req.user.userId;

  const query = `
    SELECT 
      sender_id AS "senderId",
      COUNT(*)::integer AS "count"
    FROM messages
    WHERE receiver_id = $1 AND is_read = false
    GROUP BY sender_id
  `;

  const result = await pool.query(query, [userId]);

  res.json(successResponse(result.rows, 'Unread message counts retrieved'));
});

// Mark all messages from a specific sender to the current user as read
const markAsRead = asyncHandler(async (req, res) => {
  const userId = req.user.userId;
  const { partnerId } = req.body;

  if (!partnerId) {
    return res.status(400).json({ success: false, message: 'Partner ID is required' });
  }

  const query = `
    UPDATE messages
    SET is_read = true
    WHERE receiver_id = $1 AND sender_id = $2 AND is_read = false
  `;

  await pool.query(query, [userId, partnerId]);

  res.json(successResponse(null, 'Messages marked as read'));
});

module.exports = {
  getChatHistory,
  getUnreadCounts,
  markAsRead,
};
