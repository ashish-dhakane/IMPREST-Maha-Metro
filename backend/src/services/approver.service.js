const approverModel = require('../models/approver.model');

class ApproverService {
  async getAllApprovers() {
    try {
      return await approverModel.getAllApprovers();
    } catch (error) {
      throw new Error(`Failed to fetch approvers: ${error.message}`);
    }
  }

  async getApproverById(approverId) {
    try {
      return await approverModel.getApproverById(approverId);
    } catch (error) {
      throw new Error(`Failed to fetch approver: ${error.message}`);
    }
  }

  async createApprover(approverData) {
    try {
      return await approverModel.createApprover(approverData);
    } catch (error) {
      throw new Error(`Failed to create approver: ${error.message}`);
    }
  }

  async updateApprover(approverId, approverData) {
    try {
      return await approverModel.updateApprover(approverId, approverData);
    } catch (error) {
      throw new Error(`Failed to update approver: ${error.message}`);
    }
  }

  async deleteApprover(approverId) {
    try {
      return await approverModel.deleteApprover(approverId);
    } catch (error) {
      throw new Error(`Failed to delete approver: ${error.message}`);
    }
  }

  async getApproversByDepartment(departmentId,currentUserId) {
    try {
      return await approverModel.getApproversByDepartment(departmentId,currentUserId);
    } catch (error) {
      throw new Error(`Failed to fetch department approvers: ${error.message}`);
    }
  }

  async getManagerApproversByDepartment(departmentId) {
    try {
      return await approverModel.getManagerApproversByDepartment(departmentId);
    } catch (error) {
      throw new Error(`Failed to fetch manager approvers: ${error.message}`);
    }
  }

  async assignApproverToExpense(expenseId, approverId) {
    try {
      return await approverModel.assignApproverToExpense(expenseId, approverId);
    } catch (error) {
      throw new Error(`Failed to assign approver to expense: ${error.message}`);
    }
  }

  async getApproversForExpense(expenseId) {
    try {
      return await approverModel.getApproversForExpense(expenseId);
    } catch (error) {
      throw new Error(`Failed to fetch approvers for expense: ${error.message}`);
    }
  }

  async approveExpense(expenseId, approverId, comments) {
    try {
      return await approverModel.approveExpense(expenseId, approverId, comments);
    } catch (error) {
      throw new Error(`Failed to approve expense: ${error.message}`);
    }
  }

  async rejectExpense(expenseId, approverId, comments) {
    try {
      return await approverModel.rejectExpense(expenseId, approverId, comments);
    } catch (error) {
      throw new Error(`Failed to reject expense: ${error.message}`);
    }
  }
}

module.exports = new ApproverService();
