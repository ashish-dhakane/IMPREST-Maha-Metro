const expenseModel = require('../models/expense.model');
const notificationService = require('./notificationService');
const notificationSocket = require('../sockets/notificationSocket');
const { EXPENSE_STATUS } = require('../models/expense.model');

class ExpenseService {
  // Get expenses based on user role
  async getExpensesByRole(user) {
    try {
      let expenses;

      if (user.role === 'Admin' || user.role === 'Finance') {
        expenses = await expenseModel.getAllExpenses();
      } else if (user.role === 'Manager') {
        expenses = await expenseModel.getExpensesByDepartment(user.departmentId);
      } else {
        expenses = await expenseModel.getExpensesByUser(user.userId);
      }

      return expenses;
    } catch (error) {
      throw new Error(`Failed to fetch expenses: ${error.message}`);
    }
  }

  async submitBulkExpensesDraft(expenseList, user, batchId, files, itemBillMap = {}) {
    try {
      const results = [];

      for (let i = 0; i < expenseList.length; i++) {
        const expenseData = expenseList[i];

        const payload = {
          user_id: user.userId,
          department_id: expenseData.department_id,
          bill_no: expenseData.bill_no,
          month_of_expense: expenseData.month_of_expense,
          amount: parseFloat(expenseData.amount),
          expense_date: expenseData.expense_date,
          particulars: expenseData.particulars,
          category_id: expenseData.category_id,
          remark: expenseData.remark || null,
          batch_reference_id: batchId,
          workflow_status: expenseData.workflow_status !== undefined ? expenseData.workflow_status : 0,
          status: expenseData.status,
          approved_by: null
        };

        const result = await expenseModel.insertExpenseDraft(payload);

        if (files && files.length > 0) {
          await expenseModel.insertAttachments(result.expense_id, files, batchId);
        }

        if (itemBillMap[i]) {
          await expenseModel.insertAttachments(result.expense_id, [itemBillMap[i]], batchId);
        }

        await expenseModel.insertWorkflowHistory({
          expense_id: result.expense_id,
          batch_reference_id: batchId,
          action_by: user.userId,
          action_to: null,
          action_type: 'SAVED',
          remarks: 'Saved AS DRAFT'
        });

        results.push(result);
      }

      return results;

    } catch (error) {
      throw new Error(`Bulk insert failed: ${error.message}`);
    }
  }

  /**
   * Get department manager by department ID
   * @param {number} departmentId - Department ID
   * @returns {number|null} - Manager user_id or null if not found
   */
  async getDepartmentManager(departmentId) {
    try {
      const result = await require('../config/database').query(
        `SELECT user_id FROM users 
         WHERE role_id = 2 
         AND department_id = $1 
         AND is_active = true 
         LIMIT 1`,
        [departmentId]
      );
      return result.rows.length > 0 ? result.rows[0].user_id : null;
    } catch (error) {
      console.error('Error fetching department manager:', error);
      return null;
    }
  }

  // ✅ FIXED: submitBulkExpenses
  // Fixes applied:
  //   1. Notification block moved OUTSIDE the for-loop (was firing per-item)
  //   2. results.push(result) moved INSIDE the for-loop (was inside notification block)
  //   3. socket sendToUser was using undefined `approverId` — changed to `managerId`
  //   4. socket event name was 'managerID' (wrong) — changed to 'new_notification'
  async submitBulkExpenses(expenseList, user, batchId, files, itemBillMap = {}) {
    try {
      const results = [];

      // ── ONE SUBMISSION PER MONTH CHECK ──────────────────────
      const pool = require('../config/database');
      const firstExpense = expenseList[0];
      const monthOfExpense = firstExpense.month_of_expense;

const existing = await pool.query(
  `SELECT expense_id FROM expenses 
   WHERE department_id = $1 
     AND LOWER(month_of_expense) = LOWER($2)
     AND workflow_status NOT IN (0, 10)
     AND status NOT IN ('Draft', 'Correction Needed')
   LIMIT 1`,
  [user.departmentId, monthOfExpense]
)

if (existing.rows.length > 0) {
  const err = new Error(`Your department has already submitted an imprest for ${monthOfExpense}. Only one submission is allowed per department per month.`);
  err.statusCode = 409;
  throw err;
}

      if (existing.rows.length > 0) {
        const err = new Error(`You have already submitted an imprest for ${monthOfExpense}. Only one submission is allowed per month.`);
        err.statusCode = 409;
        throw err;
      }
      // ────────────────────────────────────────────────────────

      // Automatically get the manager for the user's department
      let managerId = null;
      if (user.departmentId) {
        managerId = await this.getDepartmentManager(user.departmentId);
        if (!managerId) {
          console.warn(`No active manager found for department ${user.departmentId}. Expense will be submitted without manager assignment.`);
        }
      } else {
        throw new Error('User department not found');
      }

      for (let i = 0; i < expenseList.length; i++) {
        const expenseData = expenseList[i];

        const isManager = user.role === 'Manager';
        const targetWorkflowStatus = expenseData.workflow_status;
        let targetStatus = expenseData.status;
        if (isManager && [3, 8, 9].includes(targetWorkflowStatus)) {
          targetStatus = 'Approved';
        }

        const payload = {
          user_id: user.userId,
          department_id: expenseData.department_id,
          bill_no: expenseData.bill_no,
          month_of_expense: expenseData.month_of_expense,
          amount: parseFloat(expenseData.amount),
          expense_date: expenseData.expense_date,
          particulars: expenseData.particulars,
          category_id: expenseData.category_id,
          remark: expenseData.remark || null,
          batch_reference_id: batchId,
          approved_by: managerId,
          workflow_status: targetWorkflowStatus,
          status: targetStatus
        };

        console.log("PAYLOAD:", payload);

        const result = await expenseModel.insertExpense(payload);

        if (files && files.length > 0) {
          await expenseModel.insertAttachments(result.expense_id, files, batchId);
        }

        if (itemBillMap[i]) {
          await expenseModel.insertAttachments(result.expense_id, [itemBillMap[i]], batchId);
        }

        await expenseModel.insertWorkflowHistory({
          expense_id: result.expense_id,
          batch_reference_id: batchId,
          action_by: user.userId,
          action_to: managerId,        // ✅ records manager as the target
          action_type: 'SUBMITTED',
          remarks: 'Submitted for approval'
        });

        // ✅ FIX 2: results.push is now correctly inside the loop
        results.push(result);
      }

      // ✅ FIX 1: Notification sent ONCE after all items are inserted (outside loop)
      if (expenseList.length > 0 && managerId) {
        const firstExpense = expenseList[0];
        const month = firstExpense.month_of_expense || 'Unknown Month';
        const departmentId = firstExpense.department_id;
        let departmentName = 'Department';

        try {
          const deptResult = await require('../config/database').query(
            `SELECT department_name FROM departments WHERE department_id = $1`,
            [departmentId]
          );
          if (deptResult.rows.length > 0) {
            departmentName = deptResult.rows[0].department_name;
          }
        } catch (err) {
          console.error('Error fetching department name:', err);
        }

        const title = 'Imprest Submitted for Review';
        const message = `Imprest for ${month} (${departmentName}) has been submitted for your review.`;

        console.log("🔥 Creating notification for:", managerId);

        const notification = await notificationService.createNotification(
          managerId,
          title,
          message,
          'EXPENSE_SUBMITTED',
          batchId
        );

        console.log("📡 Sending socket to:", managerId);

        // ✅ FIX 3: was `approverId` (undefined) — now correctly `managerId`
        // ✅ FIX 4: event name was 'managerID' (wrong) — now 'new_notification'
        if (global.notificationSocket) {
          global.notificationSocket.sendToUser(
            managerId,
            'new_notification',
            notification
          );
        }
      }

      return results;

    } catch (error) {
      throw new Error(`Bulk insert failed: ${error.message}`);
    }
  }

  async updateExpenseWithHistory(expense_id, newData, user) {
    // 1. Get old data
    const existing = await expenseModel.getExpenseById(expense_id);

    if (!existing) {
      throw new Error("Expense not found");
    }

    const trackFields = [
      'amount',
      'bill_no',
      'expense_date',
      'particulars',
      'category_id'
    ];

    const changes = [];

    // 2. Compare fields
    for (const field of trackFields) {
      const oldValue = existing[field];
      const newValue = newData[field];

      if (String(oldValue) !== String(newValue)) {
        changes.push(`${field} changed from ${oldValue} to ${newValue}`);

        await expenseModel.insertEditHistory({
          expense_id,
          field_name: field,
          old_value: oldValue,
          new_value: newValue,
          changed_by: user.userId
        });
      }
    }

    // 3. Update main table
    await expenseModel.updateExpense(expense_id, newData);

    // 4. Insert workflow history (summary)
    if (changes.length > 0) {
      await expenseModel.insertWorkflowHistory({
        expense_id,
        batch_reference_id: existing.batch_reference_id,
        action_by: user.userId,
        action_to: null,
        action_type: 'UPDATED',
        remarks: changes.join(', ')
      });
    }

    return { message: "Expense updated successfully" };
  }

  // Update expense status with workflow history
  async updateExpenseStatus(expenseId, status, comments, user) {
    try {
      if (!['Approved', 'Rejected'].includes(status)) {
        throw new Error('Status must be Approved or Rejected');
      }

      const expense = await expenseModel.getExpenseById(expenseId);
      if (!expense) {
        throw new Error('Expense not found');
      }

      const updateResult = await expenseModel.updateExpenseStatus(expenseId, status);

      const workflowData = {
        expenseId: expenseId,
        actionByUserId: user.userId,
        actionType: status,
        comments: comments
      };

      await expenseModel.insertWorkflowHistory(workflowData);

      return {
        expenseId: updateResult.expense_id,
        status: updateResult.status,
        message: `Expense ${status.toLowerCase()} successfully`
      };
    } catch (error) {
      throw new Error(`Failed to update expense status: ${error.message}`);
    }
  }

  validateExpenseData(data) {
    if (!data.amount || data.amount <= 0) {
      throw new Error('Amount must be greater than 0');
    }
    if (!data.expense_date) {
      throw new Error('ExpenseDate is required');
    }
  }

  async getExpenseById(expenseId) {
    try {
      const expense = await expenseModel.getExpenseById(expenseId);
      if (!expense) {
        throw new Error('Expense not found');
      }
      return expense;
    } catch (error) {
      throw new Error(`Failed to fetch expense: ${error.message}`);
    }
  }

  async getExpenseByBatchId(batchId) {
    try {
      const expense = await expenseModel.getExpenseByBatchId(batchId);
      if (!expense) {
        throw new Error('Expense not found');
      }
      return expense;
    } catch (error) {
      throw new Error(`Failed to fetch expense: ${error.message}`);
    }
  }

  async getAttachmentsByBatchId(batchId) {
    try {
      const expense = await expenseModel.getAttachmentsByBatchId(batchId);
      if (!expense) {
        throw new Error('Expense not found');
      }
      return expense;
    } catch (error) {
      throw new Error(`Failed to fetch expense: ${error.message}`);
    }
  }

  async getExpenseAndAttachmentsByUserId(userId) {
    try {
      const expense = await expenseModel.getExpenseAndAttachmentsByUserId(userId);
      if (!expense) {
        throw new Error('Expense not found');
      }
      return expense;
    } catch (error) {
      throw new Error(`Failed to fetch expense: ${error.message}`);
    }
  }

  async getExpenseByUserId(userId) {
    try {
      const expense = await expenseModel.getExpenseByUserId(userId);
      if (!expense) {
        throw new Error('Expense not found');
      }
      return expense;
    } catch (error) {
      throw new Error(`Failed to fetch expense: ${error.message}`);
    }
  }

  async getAttachmentsByUserId(userId) {
    try {
      const expense = await expenseModel.getAttachmentsByUserId(userId);
      if (!expense) {
        throw new Error('Expense not found');
      }
      return expense;
    } catch (error) {
      throw new Error(`Failed to fetch expense: ${error.message}`);
    }
  }

  async submitSelectedExpenses(expenseIds, userId, actionTo) {
    for (const expenseId of expenseIds) {
      await expenseModel.insertWorkflowHistory({
        expense_id: expenseId,
        action_by: userId,
        action_to: actionTo,
      });
    }
  }

  async getBalance({ departmentId, year, month }) {
    try {
      return await expenseModel.getBalance(departmentId, year, month);
    } catch (error) {
      throw new Error(`Failed to fetch balance: ${error.message}`);
    }
  }

  async saveBalance({ departmentId, year, month, cashInHand = 0, cashInBank = 0 }) {
    const expenseMonth = `${year}-${month}-01`;
    return await expenseModel.upsertBalance({
      departmentId,
      expenseMonth,
      cashInHand,
      cashInBank,
    });
  }

  async getForwardedExpenses(userId) {
    try {
      const pool = require('../config/database');
      const query = `
        SELECT
          e.expense_id,
          e.user_id,
          e.department_id,
          e.bill_no,
          e.approved_by,
          e.month_of_expense,
          e.amount,
          e.expense_date,
          e.expense_date AS bill_date,
          e.particulars,
          e.status,
          e.created_at,
          e.modified_on,
          e.category_id,
          e.workflow_status,
          e.remark,
          e.forwarded,
          e.batch_reference_id,
          u.user_name,
          u.email,
          d.department_name,
          c.category_name,
          COALESCE(
            json_agg(
              json_build_object(
                'attachment_id', ea.attachment_id,
                'file_name', ea.file_name,
                'file_path', ea.file_path,
                'content_type', ea.content_type,
                'file_size', ea.file_size
              )
            ) FILTER (WHERE ea.attachment_id IS NOT NULL),
            '[]'
          ) AS attachments
        FROM expenses e
        LEFT JOIN users u ON e.user_id = u.user_id
        LEFT JOIN departments d ON e.department_id = d.department_id
        LEFT JOIN categories c ON e.category_id = c.category_id
        INNER JOIN expense_workflow_history h ON h.expense_id = e.expense_id
        LEFT JOIN expense_attachments ea ON e.expense_id = ea.expense_id
        WHERE h.action_to = $1
          AND h.action_type IN ('SUBMITTED', 'Forwarded')
AND e.status IN ('Pending', 'Correction Needed')
AND e.workflow_status = 1       
 GROUP BY e.expense_id, u.user_id, d.department_id, c.category_id
        ORDER BY e.created_at DESC
      `;
      const result = await pool.query(query, [userId]);
      return result.rows;
    } catch (error) {
      throw new Error(`Failed to fetch forwarded expenses: ${error.message}`);
    }
  }

  async getDepartmentExpenses(user, month, year, status) {
    try {
      const pool = require('../config/database');
      let query;
      let params = [];
      let idx = 1;

      if (user.role === 'Admin' || ['finance', 'finance 1', 'finance 2', 'finance 3'].includes((user.role || '').toLowerCase())) {
        query = `
          SELECT e.*, u.user_name, d.department_name, c.category_name,
          COALESCE(
            json_agg(
              json_build_object(
                'attachment_id', ea.attachment_id,
                'file_name', ea.file_name,
                'file_path', ea.file_path,
                'content_type', ea.content_type,
                'file_size', ea.file_size
              )
            ) FILTER (WHERE ea.attachment_id IS NOT NULL),
            '[]'
          ) AS attachments
          FROM expenses e
          LEFT JOIN users u ON e.user_id = u.user_id
          LEFT JOIN departments d ON e.department_id = d.department_id
          LEFT JOIN categories c ON e.category_id = c.category_id
          LEFT JOIN expense_attachments ea ON e.expense_id = ea.expense_id
          WHERE e.workflow_status IN (3,4,5,8,9)
        `;
      } else {
        query = `
          SELECT e.*, u.user_name, d.department_name, c.category_name,
          COALESCE(
            json_agg(
              json_build_object(
                'attachment_id', ea.attachment_id,
                'file_name', ea.file_name,
                'file_path', ea.file_path,
                'content_type', ea.content_type,
                'file_size', ea.file_size
              )
            ) FILTER (WHERE ea.attachment_id IS NOT NULL),
            '[]'
          ) AS attachments
          FROM expenses e
          LEFT JOIN users u ON e.user_id = u.user_id
          LEFT JOIN departments d ON e.department_id = d.department_id
          LEFT JOIN categories c ON e.category_id = c.category_id
          LEFT JOIN expense_attachments ea ON e.expense_id = ea.expense_id
          WHERE e.department_id = $1
        `;
        params = [user.departmentId];
        idx = 2;
      }

      if (month) {
        query += ` AND EXTRACT(MONTH FROM e.expense_date) = $${idx++}`;
        params.push(parseInt(month));
      }
      if (year) {
        query += ` AND EXTRACT(YEAR FROM e.expense_date) = $${idx++}`;
        params.push(parseInt(year));
      }
      if (status && status !== 'All') {
        query += ` AND e.status = $${idx++}`;
        params.push(status);
      }

      query += ` GROUP BY e.expense_id, u.user_id, d.department_id, c.category_id ORDER BY e.created_at DESC`;

      const result = await pool.query(query, params);
      return result.rows;
    } catch (error) {
      throw new Error(`Failed to fetch department expenses: ${error.message}`);
    }
  }
}

module.exports = new ExpenseService();