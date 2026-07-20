const { asyncHandler } = require('../middlewares/errorHandler');
const departmentService = require('../services/departmentService');

const successResponse = (data, message = '') => ({ success: true, data, message });
const errorResponse = (message) => ({ success: false, data: null, message });   

const getAllDepartments = asyncHandler(async (req, res) => {
  const departments = await departmentService.getAllDepartments();

  res.json(successResponse(departments, 'Departments retrieved successfully'));
});

const getDepartmentById = asyncHandler(async (req, res) => {
  const departmentId = parseInt(req.params.id, 10);
  if (!departmentId || isNaN(departmentId)) {
    return res.status(400).json(errorResponse('Invalid department ID'));
  }

  const department = await departmentService.getDepartmentById(departmentId);
  res.json(successResponse(department, 'Department retrieved successfully'));
});


module.exports = {
    getAllDepartments,
    getDepartmentById
}