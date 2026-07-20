const express = require('express');
const router = express.Router();
const {
  assignManagerToDepartment,
  removeManagerFromDepartment,
  getDepartmentWithManager,
  getAllDepartmentsWithManagers,
  getAvailableManagers,
  getManagerForDepartment
} = require('../controllers/departmentManagerController');
const { authenticateToken } = require('../middlewares/authMiddleware');

// SPECIFIC routes first (before /:departmentId)
router.get('/available/list', authenticateToken, getAvailableManagers);
router.get('/', authenticateToken, getAllDepartmentsWithManagers);
router.post('/assign', authenticateToken, assignManagerToDepartment);
router.delete('/:departmentId/manager', authenticateToken, removeManagerFromDepartment);
router.get('/:departmentId/manager', authenticateToken, getManagerForDepartment);
router.get('/:departmentId', authenticateToken, getDepartmentWithManager);

module.exports = router;