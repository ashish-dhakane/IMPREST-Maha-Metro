const { asyncHandler } = require('../middlewares/errorHandler');
const approverService = require('../services/approver.service');

const successResponse = (data, message = '') => ({ success: true, data, message });
const errorResponse = (message) => ({ success: false, data: null, message });

const getAllApprovers = asyncHandler(async (req, res) => {
  const approvers = await approverService.getAllApprovers();
  res.json(successResponse(approvers, 'Approvers retrieved successfully'));
});

const getApproverById = asyncHandler(async (req, res) => {
  const approverId = parseInt(req.params.id, 10);
  if (!approverId || isNaN(approverId)) {
    return res.status(400).json(errorResponse('Invalid approver ID'));
  }

  const approver = await approverService.getApproverById(approverId);
  res.json(successResponse(approver, 'Approver retrieved successfully'));
});

const createApprover = asyncHandler(async (req, res) => {
  const approverData = req.body;
  const createdApprover = await approverService.createApprover(approverData);
  res.status(201).json(successResponse(createdApprover, 'Approver created successfully'));
});

const updateApprover = asyncHandler(async (req, res) => {
  const approverId = parseInt(req.params.id, 10);
  if (!approverId || isNaN(approverId)) {
    return res.status(400).json(errorResponse('Invalid approver ID'));
  }

  const approverData = req.body;
  const updatedApprover = await approverService.updateApprover(approverId, approverData);
  res.json(successResponse(updatedApprover, 'Approver updated successfully'));
});

const deleteApprover = asyncHandler(async (req, res) => {
  const approverId = parseInt(req.params.id, 10);
  if (!approverId || isNaN(approverId)) {
    return res.status(400).json(errorResponse('Invalid approver ID'));
  }

  const deletedApprover = await approverService.deleteApprover(approverId);
  res.json(successResponse(deletedApprover, 'Approver deleted successfully'));
});

const getApproversByDepartment = asyncHandler(async (req, res) => {
  console.log("Fetching approvers for department IM HEREE:", req.params.currentUserId);
  // const currentUserId = req.params.currentUserId ? req.params.currentUserId : null; // Assuming user ID is available in req.user
  const { currentUserId } = req.query;
  const departmentId = parseInt(req.params.departmentId, 10);
  if (!departmentId || isNaN(departmentId)) {
    return res.status(400).json(errorResponse('Invalid department ID'));
  }

  const approvers = await approverService.getApproversByDepartment(departmentId,currentUserId);
  res.json(approvers);
});

const getManagerApproversByDepartment = asyncHandler(async (req, res) => {
  const departmentId = parseInt(req.params.departmentId, 10);
  if (!departmentId || isNaN(departmentId)) {
    return res.status(400).json(errorResponse('Invalid department ID'));
  }

  const approvers = await approverService.getManagerApproversByDepartment(departmentId);
  res.json(approvers);
});

const assignApproverToExpense = asyncHandler(async (req, res) => {
  const { expenseId, approverId } = req.body;

  if (!expenseId || !approverId) {
    return res.status(400).json(errorResponse('Expense ID and approver ID are required'));
  }

  const assignment = await approverService.assignApproverToExpense(expenseId, approverId);
  res.status(201).json(successResponse(assignment, 'Approver assigned to expense successfully'));
});

const getApproversForExpense = asyncHandler(async (req, res) => {
  const expenseId = req.params.expenseId;
  if (!expenseId) {
    return res.status(400).json(errorResponse('Invalid expense ID'));
  }

  const approvers = await approverService.getApproversForExpense(expenseId);
  res.json(successResponse(approvers, 'Approvers assigned to expense retrieved successfully'));
});

const approveExpense = asyncHandler(async (req, res) => {
  const expenseId = req.params.expenseId;
  const { approverId, comments } = req.body;

  if (!expenseId || !approverId) {
    return res.status(400).json(errorResponse('Expense ID and approver ID are required'));
  }

  const result = await approverService.approveExpense(expenseId, approverId, comments);

  if (!result) {
    return res.status(404).json(errorResponse('Expense not found'));
  }

  res.json(successResponse(result, 'Expense approved successfully'));
});

const rejectExpense = asyncHandler(async (req, res) => {
  const expenseId = req.params.expenseId;
  const { approverId, comments } = req.body;

  if (!expenseId || !approverId) {
    return res.status(400).json(errorResponse('Expense ID and approver ID are required'));
  }

  const result = await approverService.rejectExpense(expenseId, approverId, comments);

  if (!result) {
    return res.status(404).json(errorResponse('Expense not found'));
  }

  res.json(successResponse(result, 'Expense rejected successfully'));
});

module.exports = {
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
};
