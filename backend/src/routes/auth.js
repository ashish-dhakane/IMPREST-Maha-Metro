const express = require('express');
const router = express.Router();
const { login, register, getProfile } = require('../controllers/authController');
const { authenticateToken } = require('../middlewares/authMiddleware');
const pool = require('../config/database');

// Public routes
router.post('/login', login);
router.post('/register', register);

// ✅ NEW: Check if a department already has a manager (public — called during registration)
router.get('/check-manager/:departmentId', async (req, res) => {
  try {
    const { departmentId } = req.params;
    const result = await pool.query(
      `SELECT user_id FROM users 
       WHERE role_id = 2 
       AND department_id = $1 
       AND is_active = true 
       LIMIT 1`,
      [departmentId]
    );
    res.json({ hasManager: result.rows.length > 0 });
  } catch (err) {
    res.status(500).json({ hasManager: false, error: err.message });
  }
});

// Protected routes
router.get('/profile', authenticateToken, getProfile);

module.exports = router;