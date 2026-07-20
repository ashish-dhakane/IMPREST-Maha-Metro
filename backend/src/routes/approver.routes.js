const express = require('express');
const router = express.Router();
const {
  getAllApprovers,
  getApproverById,
  createApprover,
  updateApprover,
  deleteApprover,
  getApproversByDepartment,
  getManagerApproversByDepartment,
  assignApproverToExpense,
  getApproversForExpense,
  approveExpense,
  rejectExpense,
} = require('../controllers/approver.controller');
const { authenticateToken } = require('../middlewares/authMiddleware');
const pool = require('../config/database');

// All approver routes require authentication
// router.use(authenticateToken);

router.get('/forward-list', authenticateToken, async (req, res) => {
  try {
    const currentUserId = req.user.userId;
    const result = await pool.query(
      `SELECT u.user_id AS "userId", u.user_name AS "userName", u.email, u.role_id AS "roleId", u.department_id AS "departmentId", r.role_name AS "roleName"
       FROM users u
       LEFT JOIN roles r ON u.role_id = r.role_id
       WHERE u.user_id != $1
         AND u.role_id IN (2, 3, 4, 5)
       ORDER BY u.user_name`,
      [currentUserId]
    );
    res.json({ success: true, data: result.rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/approvers/all', getAllApprovers);
router.get('/approvers/details/:id', getApproverById);
router.get('/getUsersByDepartmentId/:departmentId', getApproversByDepartment);
router.get('/ManagerApprovers/:departmentId', getManagerApproversByDepartment);
router.get('/approvers/expense/:expenseId', getApproversForExpense);


router.post('/approvers', createApprover);
router.put('/approvers/:id', updateApprover);
router.delete('/approvers/:id', deleteApprover);

router.post('/approvers/assign-expense', assignApproverToExpense);
router.put('/approvers/approve-expense/:expenseId', approveExpense);
router.put('/approvers/reject-expense/:expenseId', rejectExpense);

module.exports = router;
