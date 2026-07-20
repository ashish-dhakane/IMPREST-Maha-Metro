const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { authenticateToken } = require('../middlewares/authMiddleware');

// ─── GET /Users — Get all users (Admin only) ─────────────────────────────────
router.get('/', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT 
        u.user_id       AS "userId",
        u.user_name     AS "userName",
        u.email,
        u.role_id       AS "roleId",
        u.department_id AS "departmentId",
        u.is_active     AS "isActive",
        r.role_name     AS "role",
        d.department_name AS "departmentName"
FROM users u
LEFT JOIN roles r ON u.role_id = r.role_id
LEFT JOIN departments d ON u.department_id = d.department_id
WHERE u.is_active = true
ORDER BY u.user_id ASC
    `);
    res.json(result.rows);
  } catch (err) {
    console.error('GET /Users error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─── PUT /Users/update — Update a user (Admin only) ──────────────────────────
router.put('/update', authenticateToken, async (req, res) => {
  try {
    const { UserId, roleId, departmentId, isActive } = req.body;

    if (!UserId) {
      return res.status(400).json({ success: false, message: 'UserId is required' });
    }

    await pool.query(
      `UPDATE users 
       SET role_id = COALESCE($1, role_id),
           department_id = $2,
           is_active = COALESCE($3, is_active)
       WHERE user_id = $4`,
      [roleId || null, departmentId || null, isActive !== undefined ? isActive : null, UserId]
    );

    res.json({ success: true, message: 'User updated successfully' });
  } catch (err) {
    console.error('PUT /Users/update error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─── DELETE /Users/:id — Delete/deactivate a user (Admin only) ───────────────
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query(
      `UPDATE users SET is_active = false WHERE user_id = $1`,
      [id]
    );
    res.json({ success: true, message: 'User deactivated successfully' });
  } catch (err) {
    console.error('DELETE /Users error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;