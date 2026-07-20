const pool = require('../config/database');

// Status constants
const EXPENSE_STATUS = {
  PENDING: 'Pending',
  APPROVED: 'Approved',
  REJECTED: 'Rejected'
};

class ExpenseModel {
  // Get all expenses with user and department details
  async getAllExpenses() {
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
        u.user_name,
        u.email,
        d.department_name
      FROM expenses e
      LEFT JOIN users u ON e.user_id = u.user_id
      LEFT JOIN departments d ON e.department_id = d.department_id
      ORDER BY e.created_at DESC
    `;
    const result = await pool.query(query);
    return result.rows;
  }

  // Get expenses by department
  async getExpensesByDepartment(departmentId) {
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
        u.user_name,
        u.email,
        d.department_name
      FROM expenses e
      LEFT JOIN users u ON e.user_id = u.user_id
      LEFT JOIN departments d ON e.department_id = d.department_id
      WHERE e.department_id = $1
      ORDER BY e.created_at DESC
    `;
    const result = await pool.query(query, [departmentId]);
    return result.rows;
  }

  // Get expenses by user
  async getExpensesByUser(userId) {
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
        u.user_name,
        u.email,
        d.department_name
      FROM expenses e
      LEFT JOIN users u ON e.user_id = u.user_id
      LEFT JOIN departments d ON e.department_id = d.department_id
      WHERE e.user_id = $1
      ORDER BY e.created_at DESC
    `;
    const result = await pool.query(query, [userId]);
    return result.rows;
  }

  // Insert new expense
  async insertExpense(expenseData) {
    const {
      user_id,
      department_id,
      bill_no,
      approved_by,
      month_of_expense,
      amount,
      expense_date,
      particulars,
      category_id,
      remark,
      batch_reference_id,
      workflow_status,
      status
    } = expenseData;
    const query = `
      INSERT INTO expenses (
        user_id,
        department_id,
        bill_no,
        approved_by,
        month_of_expense,
        amount,
        expense_date,
        particulars,
        status,
        created_at,
        modified_on,
        category_id,
        workflow_status,
        remark,
        forwarded,
        batch_reference_id
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, NOW(), NOW(), $10, $11, $12, $13, $14
      )
      RETURNING expense_id
    `;

    const values = [
      user_id,
      department_id,
      bill_no,
      approved_by,  
      month_of_expense,
      amount,
      expense_date,
      particulars,
      status !== undefined ? status : EXPENSE_STATUS.PENDING,
      category_id,
      workflow_status !== undefined ? workflow_status : 1, // workflow_status
      remark,
      false, // forwarded
      batch_reference_id
    ];

    const result = await pool.query(query, values);
    
    return result.rows[0];
  }

  async insertExpenseDraft(expenseData) {
    const {
      user_id,
      department_id,
      bill_no,
      approved_by,
      month_of_expense,
      amount,
      expense_date,
      particulars,
      category_id,
      remark,
      batch_reference_id,
      workflow_status,
      status
    } = expenseData;

    const query = `
      INSERT INTO expenses (
        user_id,
        department_id,
        bill_no,
        approved_by,
        month_of_expense,
        amount,
        expense_date,
        particulars,
        status,
        created_at,
        modified_on,
        category_id,
        workflow_status,
        remark,
        forwarded,
        batch_reference_id
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, NOW(), NOW(), $10, $11, $12, $13, $14
      )
      RETURNING expense_id
    `;

    const values = [
      user_id,
      department_id,
      bill_no,
      approved_by, // approved_by
      month_of_expense,
      amount,
      expense_date,
      particulars,
      status !== undefined ? status : EXPENSE_STATUS.PENDING,
      category_id,
      workflow_status !== undefined ? workflow_status : 0, // workflow_status
      remark,
      false, // forwarded
      batch_reference_id
    ];

    const result = await pool.query(query, values);
    
    return result.rows[0];
  }

  async insertAttachments(expense_id, files, batchId) {
  const query = `
    INSERT INTO expense_attachments (
      expense_id,
      file_path,
      file_name,
      content_type,
      file_size,
      batch_reference_id
    ) VALUES ($1, $2, $3, $4, $5, $6)
  `;

  for (const file of files) {
    const values = [
      expense_id,
      file.path,          // uploads/xxxx.pdf
      file.originalname,  // actual name
      file.mimetype,      // content_type
      file.size,          // file size
      batchId             // batch reference
    ];

    await pool.query(query, values);
  }
}

async getAttachmentsByBatchId(batchId) {
  const query = `
    SELECT 
      attachment_id,
      expense_id,
      file_path,
      file_name,
      content_type,
      file_size,
      batch_reference_id
      
    FROM expense_attachments
    WHERE batch_reference_id = $1

  `;

  const result = await pool.query(query, [batchId]);
  return result.rows;
}

  // Update expense status
  async updateExpenseStatus(expenseId, status) {
    const query = `
      UPDATE expenses
      SET status = $1, modified_on = NOW()
      WHERE expense_id = $2
      RETURNING expense_id, status
    `;
    const result = await pool.query(query, [status, expenseId]);
    return result.rows[0];
  }

  async getExpenseById(expense_id) {
  const result = await pool.query(
    `SELECT * FROM expenses WHERE expense_id = $1`,
    [expense_id]
  );
  return result.rows[0];
}

  async insertEditHistory(data) {
  const query = `
    INSERT INTO expense_edit_history (
      expense_id,
      field_name,
      old_value,
      new_value,
      changed_by
    ) VALUES ($1, $2, $3, $4, $5)
  `;

  const values = [
    data.expense_id,
    data.field_name,
    data.old_value,
    data.new_value,
    data.changed_by
  ];

  await pool.query(query, values);
}

  // Insert workflow history
  async insertWorkflowHistory(workflowData) {
    const {
      expense_id,
      batch_reference_id,
      action_by,
      action_to,
      action_type,
      remarks
    } = workflowData;

    const query = `
      INSERT INTO expense_workflow_history (
        expense_id,
        batch_reference_id,
        action_by,
        action_to,
        action_type,
        remarks
      ) VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING history_id
    `;

    const values = [
      expense_id,
      batch_reference_id || null,
      action_by,
      action_to || null,
      action_type,
      remarks || ''
    ];

    const result = await pool.query(query, values);
    return result.rows[0];
  }

  // Get expense by ID
  async getExpenseById(expenseId) {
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
        d.department_name
      FROM expenses e
      LEFT JOIN users u ON e.user_id = u.user_id
      LEFT JOIN departments d ON e.department_id = d.department_id
      WHERE e.expense_id = $1
    `;
    const result = await pool.query(query, [expenseId]);
    return result.rows[0];
  }

   async getExpenseByBatchId(batch_id) {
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
        d.department_name
      FROM expenses e
      LEFT JOIN users u ON e.user_id = u.user_id
      LEFT JOIN departments d ON e.department_id = d.department_id
      WHERE e.batch_reference_id = $1
    `;
    const result = await pool.query(query, [batch_id]);
    return result.rows[0];
  }

  async insertWorkflowHistory(data) {
  const query = `
    INSERT INTO expense_workflow_history (
      expense_id,
      action_by_user_id,
      action_to_user_id,
      action_type,
      comments,
      action_date
    ) VALUES ($1, $2, $3, $4, $5, NOW())
  `;

  const values = [
    data.expense_id,
    data.action_by,
    data.action_to,
    data.action_type,
    data.remarks || null
  ];

  await pool.query(query, values);
}

  async insertEditHistory(data) {
  const query = `
    INSERT INTO expense_edit_history (
      expense_id,
      field_name,
      old_value,
      new_value,
      changed_by
    ) VALUES ($1, $2, $3, $4, $5)
  `;

  const values = [
    data.expense_id,
    data.field_name,
    data.old_value,
    data.new_value,
    data.changed_by
  ];

  await pool.query(query, values);
}

  async getExpenseAndAttachmentsByUserId(userId) {
    // const query = `
    //     SELECT
    //   e.*,
    //   u.user_name,
    //   u.email,
    //   d.department_name,
    //   c.category_name,
    //   COALESCE(
    //     json_agg(
    //       json_build_object(
    //         'attachment_id', ea.attachment_id,
    //         'file_name', ea.file_name,
    //         'file_path', ea.file_path,
    //         'content_type', ea.content_type,
    //         'file_size', ea.file_size
    //       )
    //     ) FILTER (WHERE ea.attachment_id IS NOT NULL),
    //     '[]'
    //   ) AS attachments
    // FROM expenses e
    // LEFT JOIN users u ON e.user_id = u.user_id
    // LEFT JOIN departments d ON e.department_id = d.department_id
    // LEFT JOIN expense_attachments ea ON e.expense_id = ea.expense_id
    // LEFT JOIN categories c ON e.category_id = c.category_id
    // WHERE e.user_id = $1
    // GROUP BY e.expense_id, u.user_name, u.email, d.department_name, c.category_name
    // ORDER BY e.created_at DESC;`;

    const query = `
    SELECT
  e.*,
  e.rejection_reason,
  e.finance_rejection_reason,
  u.user_name,
  u.email,
  d.department_name,
  c.category_name,
  ru.user_name AS rejected_by_name,
  ru.user_name AS rejected_by_user_name,

  -- Workflow status label
  CASE 
    WHEN h.action_type = 'SAVED' AND h.action_to IS NULL THEN false
    ELSE true
  END AS is_submitted,

  CASE 
    WHEN h.action_type = 'SAVED' AND h.action_to IS NULL THEN 'DRAFT'
    WHEN e.workflow_status = 3 THEN 'PENDING_FINANCE'
    WHEN e.workflow_status = 4 THEN 'FINANCE_APPROVED'
    WHEN e.workflow_status = 5 THEN 'FINANCE_REJECTED'
    WHEN e.status = 'Rejected' THEN 'MANAGER_REJECTED'
    WHEN e.status = 'Approved' THEN 'MANAGER_APPROVED'
    ELSE 'SUBMITTED'
  END AS status_label,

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
LEFT JOIN users ru ON e.rejected_by = ru.user_id
LEFT JOIN departments d ON e.department_id = d.department_id
LEFT JOIN categories c ON e.category_id = c.category_id
LEFT JOIN expense_attachments ea ON e.expense_id = ea.expense_id

-- LATEST HISTORY
LEFT JOIN LATERAL (
  SELECT *
  FROM expense_workflow_history h
  WHERE h.expense_id = e.expense_id
  ORDER BY h.created_at DESC
  LIMIT 1
) h ON true

WHERE e.user_id = $1

GROUP BY 
  e.expense_id, 
  u.user_name, 
  u.email, 
  d.department_name, 
  c.category_name,
  ru.user_name,
  ru.user_name,
  h.action_type,
  h.action_to

ORDER BY e.created_at DESC;`;

    const result = await pool.query(query, [userId]);
    return result.rows; 

  }

  async getAttachmentsByUserId(userId) {
  const query = `
    SELECT 
      ea.attachment_id,
      ea.expense_id,
      ea.file_path,
      ea.file_name,
      ea.content_type,
      ea.file_size,
      ea.batch_reference_id
    FROM expense_attachments ea
    JOIN expenses e ON ea.expense_id = e.expense_id
    WHERE e.user_id = $1
    ORDER BY ea.attachment_id DESC
  `;

  const result = await pool.query(query, [userId]);
  return result.rows;
}

async getExpenseByUserId(userId) {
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
      d.department_name
    FROM expenses e
    LEFT JOIN users u ON e.user_id = u.user_id
    LEFT JOIN departments d ON e.department_id = d.department_id
    WHERE e.user_id = $1
    ORDER BY e.created_at DESC
  `;

  const result = await pool.query(query, [userId]);
  return result.rows; // return all, not rows[0]
}


  async upsertBalance  ({
  departmentId,
  expenseMonth,
  cashInHand,
  cashInBank,
})  {
  const query = `
    INSERT INTO monthly_balance (
      department_id,
      expense_month,
      cash_in_hand,
      cash_in_bank
    )
    VALUES ($1, $2, $3, $4)
    ON CONFLICT (department_id, expense_month)
    DO UPDATE SET
      cash_in_hand = EXCLUDED.cash_in_hand,
      cash_in_bank = EXCLUDED.cash_in_bank,
      updated_at = CURRENT_TIMESTAMP
    RETURNING *;
  `;

  const values = [
    departmentId,
    expenseMonth,
    cashInHand,
    cashInBank,
  ];

  const result = await pool.query(query, values);

  return result.rows[0];
};

async markExpenseAsSubmitted(expenseId)  {
  const query = `
    UPDATE expenses
    SET is_submitted = true,
        modified_on = NOW()
    WHERE expense_id = $1
  `;

  await pool.query(query, [expenseId]);
};
 async insertWorkflowHistory ({ expense_id, action_by, action_to }) {

  const query = `
    INSERT INTO expense_workflow_history (
      expense_id,
      batch_reference_id,
      action_by,
      action_to,
      action_type,
      remarks
    )
    VALUES (
      $1,
      (SELECT batch_reference_id FROM expenses WHERE expense_id = $1),
      $2,
      $3,
      'SUBMITTED',
      'Submitted for approval'
    )
  `;

  await pool.query(query, [expense_id, action_by, action_to]);
};
  async getBalance(departmentId, year, month) {
  const query = `
      SELECT 
        cash_in_hand,
        cash_in_bank
    FROM monthly_balance
    WHERE department_id = $1
      AND expense_month = TO_DATE($2 || '-' || $3 || '-01', 'YYYY-MM-DD');
  `;

  const values = [departmentId, year, month];

  const result = await pool.query(query, values);

  return result.rows[0];
};

}

module.exports = new ExpenseModel();
module.exports.EXPENSE_STATUS = EXPENSE_STATUS;