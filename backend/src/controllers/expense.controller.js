const expenseService = require('../services/expense.service');
const { asyncHandler } = require('../middlewares/errorHandler');
const notificationService = require('../services/notificationService');
const pool = require('../config/database');

const successResponse = (data, message = '') => ({ success: true, data, message });
const errorResponse = (message) => ({ success: false, data: null, message });

// Get expenses based on user role
const getExpensesByRole = asyncHandler(async (req, res) => {
  const user = req.user;
  const expenses = await expenseService.getExpensesByRole(user);
  res.json(successResponse(expenses, 'Expenses retrieved successfully'));
});

// Submit new expense
const submitExpense = async (req, res, next) => {
  try {
  const user = req.user;
  const expenseList = JSON.parse(req.body.ExpenseDataJson);
  const batchId = req.body.BatchReferenceId;
  const allFiles = req.files || [];

  // Separate shared files (field "Files") from per-item bills (field "BillFile_N")
  const sharedFiles = allFiles.filter(f => f.fieldname === 'Files');
  const itemBillMap = {};
  allFiles
    .filter(f => f.fieldname.startsWith('BillFile_'))
    .forEach(f => {
      const idx = parseInt(f.fieldname.replace('BillFile_', ''), 10);
      itemBillMap[idx] = f;
    });

  const result = await expenseService.submitBulkExpenses(expenseList, user, batchId, sharedFiles, itemBillMap);

  res.status(201).json({ success: true, data: result });
  } catch (error) {
    if (error.statusCode === 409) {
      return res.status(409).json({ success: false, message: error.message });
    }
    next(error);
  }
};

const submitExpenseDraft = asyncHandler(async (req, res) => {
  const user = req.user;
  const expenseList = JSON.parse(req.body.ExpenseDataJson);
  const batchId = req.body.BatchReferenceId;
  const allFiles = req.files || [];

  const sharedFiles = allFiles.filter(f => f.fieldname === 'Files');
  const itemBillMap = {};
  allFiles
    .filter(f => f.fieldname.startsWith('BillFile_'))
    .forEach(f => {
      const idx = parseInt(f.fieldname.replace('BillFile_', ''), 10);
      itemBillMap[idx] = f;
    });

  const result = await expenseService.submitBulkExpensesDraft(expenseList, user, batchId, sharedFiles, itemBillMap);

  res.status(201).json({ success: true, data: result });
});

// Update expense status
const updateExpenseStatus = asyncHandler(async (req, res) => {
  const expenseId = parseInt(req.params.id, 10);
  const { status, comments } = req.body;
  const user = req.user;

  if (!expenseId || isNaN(expenseId)) {
    return res.status(400).json(errorResponse('Invalid expense ID'));
  }

  const result = await expenseService.updateExpenseStatus(expenseId, status, comments, user);
  res.json(successResponse(result, result.message));
});

// Get expense by ID
const getExpenseById = asyncHandler(async (req, res) => {
  const expenseId = parseInt(req.params.id, 10);
  if (!expenseId || isNaN(expenseId)) {
    return res.status(400).json(errorResponse('Invalid expense ID'));
  }
  const expense = await expenseService.getExpenseById(expenseId);
  res.json(successResponse(expense, 'Expense retrieved successfully'));
});

const getExpenseWithAttachments = asyncHandler(async (req, res) => {
  const batch_id = parseInt(req.params.id, 10);
  if (!batch_id || isNaN(batch_id)) {
    return res.status(400).json(errorResponse('Invalid batch ID'));
  }
  const expense = await expenseService.getExpenseByBatchId(batch_id);
  const attachments = await expenseService.getAttachmentsByBatchId(batch_id);
  res.json(successResponse({ ...expense, attachments }, 'Expense with attachments retrieved successfully'));
});

const submitSelectedExpenses = async (req, res, next) => {
  try {
    const { expenseIds, approverId } = req.body;
    const userId = req.user.userId;

    if (!expenseIds || !Array.isArray(expenseIds) || expenseIds.length === 0) {
      return res.status(400).json({ success: false, message: 'No expenses selected' });
    }
    if (!approverId) {
      return res.status(400).json({ success: false, message: 'No approver selected' });
    }

    await expenseService.submitSelectedExpenses(expenseIds, userId, approverId);
    res.json({ success: true, message: 'Expenses submitted successfully' });
  } catch (error) {
    next(error);
  }
};

const getUserExpenseWithAttachments = asyncHandler(async (req, res) => {
  const userId = req.user.userId;
  const expense = await expenseService.getExpenseAndAttachmentsByUserId(userId);

  if (!expense) {
    return res.status(404).json(errorResponse('Expense not found for this user'));
  }

  res.json(successResponse({ ...expense }, 'User expense with attachments retrieved successfully'));
});

const updateExpense = asyncHandler(async (req, res) => {
  const expense_id = req.params.id;
  const user = req.user;
  const result = await expenseService.updateExpenseWithHistory(expense_id, req.body, user);
  res.json({ success: true, message: result.message });
});

const saveBalance = async (req, res) => {
  try {
    const { departmentId, year, month, cashInHand, cashInBank } = req.body;
    if (!departmentId || !year || !month) {
      return res.status(400).json({ message: 'Missing required fields' });
    }
    const result = await expenseService.saveBalance({ departmentId, year, month, cashInHand, cashInBank });
    
    // Broadcast real-time balance update to all connected users via Socket.IO
    if (global.notificationSocket) {
      global.notificationSocket.broadcast('monthly_balance_updated', {
        departmentId,
        year,
        month,
        cashInHand,
        cashInBank
      });
    }

    return res.status(200).json({ success: true, message: 'Balance saved successfully', data: result });
  } catch (error) {
    console.error('Controller Error:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};

const getBalance = async (req, res) => {
  try {
    const { departmentId, year, month } = req.query;
    if (!departmentId || !year || !month) {
      return res.status(400).json({ message: 'Missing required parameters' });
    }
    const balance = await expenseService.getBalance({ departmentId, year, month });
    return res.status(200).json({ success: true, data: balance });
  } catch (error) {
    console.error('Controller Error:', error);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};

const getDepartmentExpenses = asyncHandler(async (req, res) => {
  const user = req.user;
  const { month, year, status } = req.query;
  const expenses = await expenseService.getDepartmentExpenses(user, month, year, status);
  res.json(expenses);
});

const getForwardedExpenses = asyncHandler(async (req, res) => {
  const user = req.user;
  const expenses = await expenseService.getForwardedExpenses(user.userId);
  res.status(200).json({ success: true, data: expenses, message: 'Forwarded expenses fetched successfully' });
});

// =============================================
// MANAGER: REJECT EXPENSES (with notifications)
// =============================================
const rejectExpenses = asyncHandler(async (req, res) => {
  const { expenseIds, rejectionReason } = req.body;
  const manager = req.user;

  if (!expenseIds || !Array.isArray(expenseIds) || expenseIds.length === 0) {
    return res.status(400).json({ success: false, message: 'No expense IDs provided' });
  }
  if (!rejectionReason || !rejectionReason.trim()) {
    return res.status(400).json({ success: false, message: 'Rejection reason is required' });
  }

  // Get manager name for notification
  const managerResult = await pool.query(
    `SELECT COALESCE(user_name, 'Manager') as full_name FROM users WHERE user_id = $1`,
    [manager.userId]
  );
  const managerName = managerResult.rows[0]?.full_name || 'Manager';

  for (const expenseId of expenseIds) {
    await pool.query(
      `UPDATE expenses SET status = 'Rejected', workflow_status = 10, rejection_reason = $2, rejected_by = $3, modified_on = NOW() WHERE expense_id = $1`,
      [expenseId, rejectionReason.trim(), manager.userId]
    );

    await pool.query(
      `INSERT INTO expense_workflow_history (expense_id, batch_reference_id, action_by, action_to, action_type, remarks)
       VALUES ($1, (SELECT batch_reference_id FROM expenses WHERE expense_id = $1), $2, NULL, 'Manager_Rejected', $3)`,
      [expenseId, manager.userId, `Rejected by Manager: ${rejectionReason.trim()}`]
    );

    const expResult = await pool.query(
      `SELECT user_id, month_of_expense FROM expenses WHERE expense_id = $1`,
      [expenseId]
    );

    if (expResult.rows.length > 0) {
      const originalUserId = expResult.rows[0].user_id;
      const month = expResult.rows[0].month_of_expense || 'Unknown Month';

      const notification = await notificationService.createNotification(
        originalUserId,
        'Request Rejected by Manager',
        `Your imprest request for ${month} was rejected by ${managerName}. Reason: ${rejectionReason.trim()}`,
        'MANAGER_REJECTED',
        expenseId
      );

      if (global.notificationSocket) {
        global.notificationSocket.sendToUser(originalUserId, 'new_notification', notification);
        // Also broadcast status update for real-time dashboard refresh
        global.notificationSocket.sendToUser(originalUserId, 'expense_status_updated', {
          expenseId,
          status: 'Rejected',
          rejectedBy: managerName,
          rejectionReason: rejectionReason.trim()
        });
      }
    }
  }

  res.status(200).json({ success: true, message: `${expenseIds.length} expense(s) rejected successfully` });
});

// =============================================
// MANAGER: APPROVE EXPENSES → Forward to Finance
// =============================================
const approveExpenses = asyncHandler(async (req, res) => {
  const { expenseIds } = req.body;
  const manager = req.user;

  if (!expenseIds || !Array.isArray(expenseIds) || expenseIds.length === 0) {
    return res.status(400).json({ success: false, message: 'No expense IDs provided' });
  }

  // Get manager name
  const managerResult = await pool.query(
    `SELECT COALESCE(user_name, 'Manager') as full_name FROM users WHERE user_id = $1`,
    [manager.userId]
  );
  const managerName = managerResult.rows[0]?.full_name || 'Manager';

  // Fetch Finance users to notify them
  const financeUsersResult = await pool.query(
    `SELECT user_id FROM users WHERE LOWER(role) IN ('finance', 'finance 1', 'finance1') LIMIT 10`
  );
  const financeUserIds = financeUsersResult.rows.map(r => r.user_id);

  for (const expenseId of expenseIds) {
    // Set workflow_status = 3 (Pending Finance) and status = Approved (by manager)
    await pool.query(
      `UPDATE expenses SET status = 'Approved', workflow_status = 3, modified_on = NOW() WHERE expense_id = $1`,
      [expenseId]
    );

    await pool.query(
      `INSERT INTO expense_workflow_history (expense_id, batch_reference_id, action_by, action_to, action_type, remarks)
       VALUES ($1, (SELECT batch_reference_id FROM expenses WHERE expense_id = $1), $2, NULL, 'Manager_Approved', 'Approved by Manager - Forwarded to Finance')`,
      [expenseId, manager.userId]
    );

    const expResult = await pool.query(
      `SELECT e.user_id, e.month_of_expense, u.user_name, d.department_name
       FROM expenses e
       LEFT JOIN users u ON e.user_id = u.user_id
       LEFT JOIN departments d ON e.department_id = d.department_id
       WHERE e.expense_id = $1`,
      [expenseId]
    );

    if (expResult.rows.length > 0) {
      const exp = expResult.rows[0];
      const originalUserId = exp.user_id;
      const month = exp.month_of_expense || 'Unknown Month';
      const userName = exp.user_name || 'User';
      const deptName = exp.department_name || 'Department';

      // Notify original user: approved by manager
      const userNotification = await notificationService.createNotification(
        originalUserId,
        'Approved by Manager',
        `Your imprest request for ${month} has been approved by ${managerName} and forwarded to Finance.`,
        'MANAGER_APPROVED',
        expenseId
      );

      if (global.notificationSocket) {
        global.notificationSocket.sendToUser(originalUserId, 'new_notification', userNotification);
        global.notificationSocket.sendToUser(originalUserId, 'expense_status_updated', {
          expenseId,
          status: 'Manager Approved',
          approvedBy: managerName
        });
      }

      // Notify Finance users about new pending request
      for (const financeUserId of financeUserIds) {
        const financeNotification = await notificationService.createNotification(
          financeUserId,
          'New Imprest Request Pending',
          `New imprest request from ${userName} (${deptName}) for ${month} is pending your approval.`,
          'FINANCE_PENDING',
          expenseId
        );

        if (global.notificationSocket) {
          global.notificationSocket.sendToUser(financeUserId, 'new_notification', financeNotification);
          // Trigger Finance dashboard to refresh department cards
          global.notificationSocket.sendToUser(financeUserId, 'finance_refresh', {
            type: 'new_pending',
            expenseId,
            departmentName: deptName
          });
        }
      }
    }
  }

  res.status(200).json({ success: true, message: `${expenseIds.length} expense(s) approved and forwarded to Finance` });
});

// =============================================
// FINANCE: APPROVE INDIVIDUAL EXPENSE
// =============================================
const financeApproveExpense = asyncHandler(async (req, res) => {
  const { expenseId } = req.params;
  const { remarks } = req.body;
  const finance = req.user;

  if (!expenseId) {
    return res.status(400).json({ success: false, message: 'Expense ID required' });
  }

  // Get finance user name
  const financeResult = await pool.query(
    `SELECT COALESCE(user_name, 'Finance') as full_name, role FROM users WHERE user_id = $1`,
    [finance.userId]
  );
  const financeName = financeResult.rows[0]?.full_name || 'Finance';
  const financeRole = financeResult.rows[0]?.role || finance.role || 'Finance';

  // Determine next status based on finance level
const roleStr = (financeResult.rows[0]?.role_name || financeResult.rows[0]?.role || '').toLowerCase().trim();
let nextStatus;
let actionType;
if (roleStr === 'finance l1') {
  nextStatus = 8;  // Forward to Finance L2
  actionType = 'Finance_L1_Approved';
} else if (roleStr === 'finance l2') {
  nextStatus = 9;  // Forward to Finance L3
  actionType = 'Finance_L2_Approved';
} else {
  // Finance L3 or Final Approval = truly final
  nextStatus = 4;
  actionType = 'Finance_Final_Approved';
}

await pool.query(
  `UPDATE expenses SET workflow_status = $3, finance_approved_by = $2, modified_on = NOW() WHERE expense_id = $1`,
  [expenseId, finance.userId, nextStatus]
);

  await pool.query(
    `INSERT INTO expense_workflow_history (expense_id, batch_reference_id, action_by, action_to, action_type, remarks)
     VALUES ($1, (SELECT batch_reference_id FROM expenses WHERE expense_id = $1), $2, NULL, $4, $3)`,
[expenseId, finance.userId, remarks ? `Approved by ${financeRole}: ${remarks}` : `Approved by ${financeRole}`, actionType]
  );

  const expResult = await pool.query(
    `SELECT e.user_id, e.month_of_expense FROM expenses e WHERE e.expense_id = $1`,
    [expenseId]
  );

  if (expResult.rows.length > 0) {
    const originalUserId = expResult.rows[0].user_id;
    const month = expResult.rows[0].month_of_expense || 'Unknown Month';

    const notification = await notificationService.createNotification(
      originalUserId,
      'Approved by Finance',
      `Your imprest request for ${month} has been approved by ${financeName} (${financeRole}).${remarks ? ' Remarks: ' + remarks : ''}`,
      'FINANCE_APPROVED',
      parseInt(expenseId)
    );

    if (global.notificationSocket) {
      global.notificationSocket.sendToUser(originalUserId, 'new_notification', notification);
      global.notificationSocket.sendToUser(originalUserId, 'expense_status_updated', {
        expenseId: parseInt(expenseId),
        status: 'Finance Approved',
        approvedBy: financeName
      });
    }
  }

  res.status(200).json({ success: true, message: 'Expense approved by Finance successfully' });
});

// =============================================
// FINANCE: REJECT INDIVIDUAL EXPENSE
// =============================================
const financeRejectExpense = asyncHandler(async (req, res) => {
  const { expenseId } = req.params;
  const { rejectionReason } = req.body;
  const finance = req.user;

  if (!expenseId) {
    return res.status(400).json({ success: false, message: 'Expense ID required' });
  }
  if (!rejectionReason || !rejectionReason.trim()) {
    return res.status(400).json({ success: false, message: 'Rejection reason is required' });
  }

  // Get finance user name
  const financeResult = await pool.query(
    `SELECT COALESCE(user_name, 'Finance') as full_name, role FROM users WHERE user_id = $1`,
    [finance.userId]
  );
  const financeName = financeResult.rows[0]?.full_name || 'Finance';
  const financeRole = financeResult.rows[0]?.role || finance.role || 'Finance';

  await pool.query(
    `UPDATE expenses SET workflow_status = 10, status = 'Rejected', finance_rejection_reason = $2, rejected_by = $3, modified_on = NOW() WHERE expense_id = $1`,
    [expenseId, rejectionReason.trim(), finance.userId]
  );

  await pool.query(
    `INSERT INTO expense_workflow_history (expense_id, batch_reference_id, action_by, action_to, action_type, remarks)
     VALUES ($1, (SELECT batch_reference_id FROM expenses WHERE expense_id = $1), $2, NULL, 'Finance_Rejected', $3)`,
    [expenseId, finance.userId, `Rejected by ${financeRole}: ${rejectionReason.trim()}`]
  );

  const expResult = await pool.query(
    `SELECT e.user_id, e.month_of_expense FROM expenses e WHERE e.expense_id = $1`,
    [expenseId]
  );

  if (expResult.rows.length > 0) {
    const originalUserId = expResult.rows[0].user_id;
    const month = expResult.rows[0].month_of_expense || 'Unknown Month';

    const notification = await notificationService.createNotification(
      originalUserId,
      'Rejected by Finance',
      `Your imprest request for ${month} was rejected by ${financeName} (${financeRole}). Reason: ${rejectionReason.trim()}`,
      'FINANCE_REJECTED',
      parseInt(expenseId)
    );

    if (global.notificationSocket) {
      global.notificationSocket.sendToUser(originalUserId, 'new_notification', notification);
      global.notificationSocket.sendToUser(originalUserId, 'expense_status_updated', {
        expenseId: parseInt(expenseId),
        status: 'Rejected',
        rejectedBy: financeName,
        rejectionReason: rejectionReason.trim()
      });
    }
  }

  res.status(200).json({ success: true, message: 'Expense rejected by Finance' });
});

// =============================================
// FINANCE: APPROVE ENTIRE BATCH
// =============================================
const financeApproveBatch = asyncHandler(async (req, res) => {
  const { batchReferenceId, remarks } = req.body;
  const finance = req.user;

  if (!batchReferenceId) {
    return res.status(400).json({ success: false, message: 'Batch reference ID required' });
  }

  const financeResult = await pool.query(
    `SELECT COALESCE(user_name, 'Finance') as full_name, role FROM users WHERE user_id = $1`,
    [finance.userId]
  );
  const financeName = financeResult.rows[0]?.full_name || 'Finance';
  const financeRole = financeResult.rows[0]?.role || finance.role || 'Finance';

  // Get all pending expenses in this batch
  const batchExpenses = await pool.query(
    `SELECT expense_id, user_id, month_of_expense FROM expenses 
     WHERE batch_reference_id = $1 AND workflow_status = 3`,
    [batchReferenceId]
  );

  if (batchExpenses.rows.length === 0) {
    return res.status(404).json({ success: false, message: 'No pending expenses found in this batch' });
  }

  const expenseIds = batchExpenses.rows.map(r => r.expense_id);

const roleStrB = (financeResult.rows[0]?.role_name || financeResult.rows[0]?.role || '').toLowerCase().trim();
let batchNextStatus;
if (roleStrB === 'finance l1') batchNextStatus = 8;
else if (roleStrB === 'finance l2') batchNextStatus = 9;
else batchNextStatus = 4; // Finance L3 = final

await pool.query(
  `UPDATE expenses SET workflow_status = $3, finance_approved_by = $2, modified_on = NOW() 
   WHERE batch_reference_id = $1 AND workflow_status = ${pendingStatusForUser}`,
  [batchReferenceId, finance.userId, batchNextStatus]
);

  for (const exp of batchExpenses.rows) {
    await pool.query(
      `INSERT INTO expense_workflow_history (expense_id, batch_reference_id, action_by, action_to, action_type, remarks)
       VALUES ($1, $2, $3, NULL, 'Finance_Batch_Approved', $4)`,
      [exp.expense_id, batchReferenceId, finance.userId, 
       remarks ? `Batch approved by ${financeRole}: ${remarks}` : `Batch approved by ${financeRole}`]
    );

    const month = exp.month_of_expense || 'Unknown Month';
    const notification = await notificationService.createNotification(
      exp.user_id,
      'Approved by Finance',
      `Your imprest request for ${month} has been approved by ${financeName} (${financeRole}).${remarks ? ' Remarks: ' + remarks : ''}`,
      'FINANCE_APPROVED',
      exp.expense_id
    );

    if (global.notificationSocket) {
      global.notificationSocket.sendToUser(exp.user_id, 'new_notification', notification);
      global.notificationSocket.sendToUser(exp.user_id, 'expense_status_updated', {
        expenseId: exp.expense_id,
        status: 'Finance Approved',
        approvedBy: financeName
      });
    }
  }

  res.status(200).json({ 
    success: true, 
    message: `Batch of ${expenseIds.length} expense(s) approved by Finance`,
    approvedCount: expenseIds.length
  });
});

// =============================================
// GET EXPENSES GROUPED BY BATCH (for Finance)
// =============================================
const getExpensesGroupedByBatch = asyncHandler(async (req, res) => {
  const { departmentId, month, year, workflowStatus } = req.query;

  let query = `
    SELECT 
      e.expense_id AS "expenseId",
      e.user_id AS "userId",
      e.department_id AS "departmentId",
      e.bill_no AS "billNo",
      e.month_of_expense AS "monthOfExpense",
      e.amount,
      e.expense_date AS "expenseDate",
      e.particulars,
      e.status,
      e.workflow_status AS "workflowStatus",
      e.remark,
      e.batch_reference_id AS "batchReferenceId",
      e.rejection_reason AS "rejectionReason",
      e.finance_rejection_reason AS "financeRejectionReason",
      e.created_at AS "createdAt",
      COALESCE(u.user_name, u.user_name || ' ' || u.user_name) AS "userName",
      d.department_name AS "departmentName",
      c.category_name AS "categoryName",
      CASE WHEN EXISTS (
        SELECT 1 FROM expense_attachments ea WHERE ea.expense_id = e.expense_id LIMIT 1
      ) THEN true ELSE false END AS "hasAttachments",
      (SELECT json_agg(json_build_object(
        'attachmentId', ea.attachment_id,
        'filePath', ea.file_path,
        'fileName', COALESCE(ea.file_name, ea.file_name),
        'contentType', ea.content_type
      )) FROM expense_attachments ea WHERE ea.expense_id = e.expense_id) AS attachments
    FROM expenses e
    LEFT JOIN users u ON e.user_id = u.user_id
    LEFT JOIN departments d ON e.department_id = d.department_id
    LEFT JOIN categories c ON e.category_id = c.category_id
    WHERE 1=1
  `;

  const params = [];
  let idx = 1;

  if (departmentId) {
    query += ` AND e.department_id = $${idx++}`;
    params.push(departmentId);
  }

  if (workflowStatus && workflowStatus !== 'All') {
    const statuses = workflowStatus.split(',').map(s => parseInt(s.trim()));
    query += ` AND e.workflow_status = ANY($${idx++}::int[])`;
    params.push(statuses);
  } else {
    // Finance sees statuses: 3 (pending L1), 4 (approved), 5 (rejected), 8 (pending L2), 9 (pending L3), 10 (correction), 11 (pending final approval)
    query += ` AND e.workflow_status IN (3, 4, 5, 8, 9, 10, 11)`;
  }

  if (month) {
    query += ` AND EXTRACT(MONTH FROM e.created_at) = $${idx++}`;
    params.push(parseInt(month));
  }

  if (year) {
    query += ` AND EXTRACT(YEAR FROM e.created_at) = $${idx++}`;
    params.push(parseInt(year));
  }

  query += ` ORDER BY e.created_at DESC`;

  const result = await pool.query(query, params);

  // Group by userId (user-wise collapsible blocks)
  const grouped = {};
  for (const row of result.rows) {
    const userId = row.userId;
    if (!grouped[userId]) {
      grouped[userId] = {
        batchReferenceId: userId, // Set batchReferenceId as userId to keep full compatibility with frontend batch tracking/approval
        userName: row.userName,
        userId: userId,
        departmentName: row.departmentName,
        expenses: []
      };
    }
    grouped[userId].expenses.push(row);
  }

  res.json(successResponse(Object.values(grouped), 'Grouped expenses retrieved successfully'));
});

// =============================================
// GET DEPARTMENTS WITH PENDING COUNT FOR FINANCE
// =============================================
const getDepartmentsWithPendingCount = asyncHandler(async (req, res) => {
  const { workflowStatus, month, year } = req.query;
  const pendingStatus = workflowStatus ? parseInt(workflowStatus) : 3;

  let query = `
    SELECT 
      d.department_id AS "departmentId",
      d.department_name AS "departmentName",
      COUNT(e.expense_id) FILTER (WHERE e.workflow_status = $1) AS "pendingCount"
    FROM departments d
    LEFT JOIN expenses e ON e.department_id = d.department_id
  `;

  const params = [pendingStatus];
  let idx = 2;

  if (month) {
    query += ` AND EXTRACT(MONTH FROM e.created_at) = $${idx++}`;
    params.push(parseInt(month));
  }
  if (year) {
    query += ` AND EXTRACT(YEAR FROM e.created_at) = $${idx++}`;
    params.push(parseInt(year));
  }

  query += ` GROUP BY d.department_id, d.department_name ORDER BY d.department_name`;

  const result = await pool.query(query, params);
  res.json(successResponse(result.rows, 'Departments with pending count retrieved'));
});

async function insertAttachments(expense_id, files, batchId) {
  const query = `
    INSERT INTO attachments (expense_id, file_path, file_name, content_type, file_size, batch_id)
    VALUES ($1, $2, $3, $4, $5, $6)
    RETURNING *
  `;
  const results = [];
  for (const file of files) {
    const result = await pool.query(query, [
      expense_id, file.path, file.originalname, file.mimetype, file.size, batchId
    ]);
    results.push(result.rows[0]);
  }
  return results;
}

module.exports = {
  getExpensesByRole,
  submitExpense,
  updateExpenseStatus,
  getExpenseById,
  getExpenseWithAttachments,
  insertAttachments,
  getUserExpenseWithAttachments,
  getBalance,
  saveBalance,
  submitExpenseDraft,
  submitSelectedExpenses,
  getForwardedExpenses,
  rejectExpenses,
  approveExpenses,
  financeApproveExpense,
  financeRejectExpense,
  financeApproveBatch,
  getExpensesGroupedByBatch,
  getDepartmentsWithPendingCount,
  updateExpense,
  getDepartmentExpenses
};
