const pool = require('../config/database');

class ApproverModel {
  async getAllApprovers() {
    const query = `
      SELECT
        approver_id,
        name,
        email,
        role,
        level,
        approval_limit,
        assigned_departments,
        created_at,
        updated_at
      FROM approvers
      ORDER BY name
    `;
    const result = await pool.query(query);
    return result.rows;
  }

  async getApproverById(approverId) {
    const query = `
      SELECT
        approver_id,
        name,
        email,
        role,
        level,
        approval_limit,
        assigned_departments,
        created_at,
        updated_at
      FROM approvers
      WHERE approver_id = $1
    `;
    const result = await pool.query(query, [approverId]);
    return result.rows[0];
  }

  async createApprover(approverData) {
    const {
      name,
      email,
      role,
      level,
      approvalLimit,
      assignedDepartments = [],
    } = approverData;

    const query = `
      INSERT INTO approvers (
        name,
        email,
        role,
        level,
        approval_limit,
        assigned_departments,
        created_at,
        updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6::int[], NOW(), NOW())
      RETURNING *
    `;

    const values = [name, email, role, level, approvalLimit, assignedDepartments];
    const result = await pool.query(query, values);
    return result.rows[0];
  }

  async updateApprover(approverId, approverData) {
    const {
      name,
      email,
      role,
      level,
      approvalLimit,
      assignedDepartments = [],
    } = approverData;

    const query = `
      UPDATE approvers
      SET
        name = $1,
        email = $2,
        role = $3,
        level = $4,
        approval_limit = $5,
        assigned_departments = $6::int[],
        updated_at = NOW()
      WHERE approver_id = $7
      RETURNING *
    `;

    const values = [name, email, role, level, approvalLimit, assignedDepartments, approverId];
    const result = await pool.query(query, values);
    return result.rows[0];
  }

  async deleteApprover(approverId) {
    const query = `
      DELETE FROM approvers
      WHERE approver_id = $1
      RETURNING approver_id
    `;
    const result = await pool.query(query, [approverId]);
    return result.rows[0];
  }

  async getApproversByDepartment(departmentId,currentUserId) {
    console.log(currentUserId);
    
    const query = `
      SELECT
        user_id,
        user_name,
        email,
        role_id,
        department_id
      FROM users
      WHERE department_id = $1
      AND user_id != $2
      ORDER BY user_name
    `;
    //const result = await pool.query(query, [departmentId]);
   const result = await pool.query(query, [departmentId, currentUserId]);
    return result.rows;
  }

  async getManagerApproversByDepartment(departmentId) {
    const query = `
      SELECT
        approver_id,
        name,
        email,
        role,
        level,
        approval_limit,
        assigned_departments
      FROM approvers
      WHERE $1 = ANY(assigned_departments)
        AND (
          level >= 2
          OR role ILIKE '%manager%'
          OR role ILIKE '%lead%'
        )
      ORDER BY name
    `;
    const result = await pool.query(query, [departmentId]);
    return result.rows;
  }

  async assignApproverToExpense(expenseId, approverId) {
    const query = `
      INSERT INTO expense_approver_assignments (
        expense_id,
        approver_id,
        assigned_at
      ) VALUES ($1, $2, NOW())
      RETURNING assignment_id, expense_id, approver_id, assigned_at
    `;
    const result = await pool.query(query, [expenseId, approverId]);
    return result.rows[0];
  }

  async getApproversForExpense(expenseId) {
    const query = `
      SELECT
        ap.approver_id,
        ap.name,
        ap.email,
        ap.role,
        ap.level,
        ap.approval_limit,
        ap.assigned_departments,
        ea.assigned_at
      FROM expense_approver_assignments ea
      JOIN approvers ap ON ap.approver_id = ea.approver_id
      WHERE ea.expense_id = $1
      ORDER BY ea.assigned_at DESC
    `;
    const result = await pool.query(query, [expenseId]);
    return result.rows;
  }

  async approveExpense(expenseId, approverId, comments) {
    const updateQuery = `
      UPDATE expenses
      SET status = 'Approved', approved_by = $1, modified_on = NOW()
      WHERE expense_id = $2
      RETURNING expense_id, status, approved_by
    `;
    const updateResult = await pool.query(updateQuery, [approverId, expenseId]);

    if (!updateResult.rowCount) {
      return null;
    }

    const workflowQuery = `
      INSERT INTO expense_workflow_history (
        expense_id,
        action_by_user_id,
        action_to_user_id,
        action_type,
        comments,
        action_date
      ) VALUES ($1, $2, NULL, 'Approved', $3, NOW())
      RETURNING workflow_history_id
    `;
    await pool.query(workflowQuery, [expenseId, approverId, comments]);

    return updateResult.rows[0];
  }

  async rejectExpense(expenseId, approverId, comments) {
    const updateQuery = `
      UPDATE expenses
      SET status = 'Rejected', approved_by = $1, modified_on = NOW()
      WHERE expense_id = $2
      RETURNING expense_id, status, approved_by
    `;
    const updateResult = await pool.query(updateQuery, [approverId, expenseId]);

    if (!updateResult.rowCount) {
      return null;
    }

    const workflowQuery = `
      INSERT INTO expense_workflow_history (
        expense_id,
        action_by_user_id,
        action_to_user_id,
        action_type,
        comments,
        action_date
      ) VALUES ($1, $2, NULL, 'Rejected', $3, NOW())
      RETURNING workflow_history_id
    `;
    await pool.query(workflowQuery, [expenseId, approverId, comments]);

    return updateResult.rows[0];
  }
}

module.exports = new ApproverModel();
