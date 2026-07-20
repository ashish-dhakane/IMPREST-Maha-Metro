const express = require('express');
const router = express.Router();
const { getAllDepartments, getDepartmentById } = require('../controllers/departmentController');
const { authenticateToken } = require('../middlewares/authMiddleware');
const pool = require('../config/database');

router.get('/getAllDepartments', getAllDepartments);
router.get('/getDepartmentById/:id', getDepartmentById);

router.put('/update-limit/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { limit } = req.body;

    if (limit === undefined || isNaN(parseFloat(limit))) {
      return res.status(400).json({ success: false, message: 'Invalid limit value' });
    }

    await pool.query(
      `UPDATE departments 
       SET limit_amount = $1 
       WHERE department_id = $2`,
      [parseFloat(limit), id]
    );

    res.json({ success: true, message: 'Department budget limit updated successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Approved departments for a period (used by Finance dashboard)
router.get('/approved-departments-for-period', authenticateToken, async (req, res) => {
  try {
    const { startDate, endDate, month, year } = req.query;
    let query = `
      SELECT DISTINCT
        d.department_id AS "departmentId",
        d.department_name AS "departmentName"
      FROM departments d
      INNER JOIN expenses e ON e.department_id = d.department_id
      WHERE e.workflow_status = 4
    `;
    const params = [];
    let idx = 1;

    if (month) { query += ` AND EXTRACT(MONTH FROM e.expense_date) = $${idx++}`; params.push(parseInt(month)); }
    if (year)  { query += ` AND EXTRACT(YEAR  FROM e.expense_date) = $${idx++}`; params.push(parseInt(year));  }

    query += ' ORDER BY d.department_name';
    const result = await pool.query(query, params);
    res.json({ success: true, data: result.rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Add this after the existing routes
router.post('/createDepartment', authenticateToken, async (req, res) => {
  try {
    const { departmentName, departmentCode, description, limit } = req.body;

    if (!departmentName || !departmentCode) {
      return res.status(400).json({ success: false, message: 'Name and Code are required' });
    }

    const result = await pool.query(
      `INSERT INTO departments (department_name, department_code, description, limit_amount)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [departmentName, departmentCode, description || '', limit || 0]
    );

    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (err) {
    console.error('Create department error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { departmentName, departmentCode, description, limit } = req.body;

    if (!departmentName || !departmentCode) {
      return res.status(400).json({ success: false, message: 'Name and Code are required' });
    }

    const result = await pool.query(
      `UPDATE departments 
       SET department_name = $1, 
           department_code = $2, 
           description     = $3,
           limit_amount    = $4
       WHERE department_id = $5
       RETURNING *`,
      [departmentName, departmentCode, description || '', limit || 0, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Department not found' });
    }

    res.json({ success: true, data: result.rows[0], message: 'Department updated successfully' });
  } catch (err) {
    console.error('Update department error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});
module.exports = router;