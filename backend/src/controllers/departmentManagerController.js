const departmentManagerService = require('../services/departmentManagerService');
const { asyncHandler } = require('../middlewares/errorHandler');

/**
 * Controller for managing department managers
 */

// Assign manager to department
const assignManagerToDepartment = asyncHandler(async (req, res) => {
  const { departmentId, managerId } = req.body;
  const user = req.user;

  if (!departmentId || !managerId) {
    return res.status(400).json({
      success: false,
      message: 'departmentId and managerId are required'
    });
  }

  // Check authorization: only admin/finance can assign managers
  if (!['Admin', 'Finance'].includes(user.role)) {
    return res.status(403).json({
      success: false,
      message: 'Only admins can assign managers to departments'
    });
  }

  const result = await departmentManagerService.assignManagerToDepartment(
    departmentId,
    managerId
  );

  res.json(result);
});

// Remove manager from department
const removeManagerFromDepartment = asyncHandler(async (req, res) => {
  const { departmentId } = req.params;
  const user = req.user;

  if (!departmentId) {
    return res.status(400).json({
      success: false,
      message: 'departmentId is required'
    });
  }

  // Check authorization
  if (!['Admin', 'Finance'].includes(user.role)) {
    return res.status(403).json({
      success: false,
      message: 'Only admins can manage department managers'
    });
  }

  const result = await departmentManagerService.removeManagerFromDepartment(departmentId);
  res.json(result);
});

// Get department with manager
const getDepartmentWithManager = asyncHandler(async (req, res) => {
  const { departmentId } = req.params;

  if (!departmentId) {
    return res.status(400).json({
      success: false,
      message: 'departmentId is required'
    });
  }

  const data = await departmentManagerService.getDepartmentWithManager(departmentId);
  res.json({ success: true, data });
});

// Get all departments with managers
const getAllDepartmentsWithManagers = asyncHandler(async (req, res) => {
  const data = await departmentManagerService.getAllDepartmentsWithManagers();
  res.json({ success: true, data });
});

// Get available managers (not yet assigned to any department)
const getAvailableManagers = asyncHandler(async (req, res) => {
  const data = await departmentManagerService.getAvailableManagers();
  res.json({ success: true, data });
});

// Get manager for a specific department
const getManagerForDepartment = asyncHandler(async (req, res) => {
  const { departmentId } = req.params;

  if (!departmentId) {
    return res.status(400).json({
      success: false,
      message: 'departmentId is required'
    });
  }

  const data = await departmentManagerService.getManagerForDepartment(departmentId);
  res.json({ success: true, data });
});

module.exports = {
  assignManagerToDepartment,
  removeManagerFromDepartment,
  getDepartmentWithManager,
  getAllDepartmentsWithManagers,
  getAvailableManagers,
  getManagerForDepartment
};
