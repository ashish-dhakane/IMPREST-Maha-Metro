/**
 * SubmitExpense routes — covers all /api/SubmitExpense/* paths
 * that the frontend currently calls. Previously these were on a
 * separate .NET backend; now implemented in Node.js.
 */
const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { authenticateToken } = require('../middlewares/authMiddleware');
const upload = require('../middlewares/upload');
const notificationService = require('../services/notificationService');

// ─── GET /SubmitExpense/my-expenses ──────────────────────────────────────────
router.get('/my-expenses', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { month, year, status } = req.query;

    let query = `
      SELECT
        e.expense_id    AS "expenseId",
        e.user_id       AS "userId",
        e.department_id AS "departmentId",
        e.bill_no       AS "billNo",
        e.approved_by   AS "approverId",
        e.month_of_expense AS "monthOfExpense",
        e.amount,
        e.expense_date  AS "expenseDate",
        e.particulars,
        e.status,
        e.workflow_status AS "workflowStatus",
        e.remark,
        e.rejection_reason AS "rejectionReason",
        e.finance_rejection_reason AS "financeRejectionReason",
        e.batch_reference_id AS "batchReferenceId",
        e.created_at    AS "createdAt",
        COALESCE(u.user_name, u.user_name || ' ' || u.user_name) AS "userName",
        d.department_name AS "departmentName",
        c.category_name   AS "categoryName",
        ru.user_name      AS "rejectedByName",
        COALESCE(
          json_agg(json_build_object(
            'attachment_id', ea.attachment_id,
            'file_name',     ea.file_name,
            'file_path',     ea.file_path,
            'content_type',  ea.content_type,
            'file_size',     ea.file_size
          )) FILTER (WHERE ea.attachment_id IS NOT NULL),
          '[]'
        ) AS attachments
      FROM expenses e
      LEFT JOIN users u  ON e.user_id       = u.user_id
      LEFT JOIN users ru ON e.rejected_by   = ru.user_id
      LEFT JOIN departments d ON e.department_id = d.department_id
      LEFT JOIN categories  c ON e.category_id   = c.category_id
      LEFT JOIN expense_attachments ea ON ea.expense_id = e.expense_id
      WHERE e.user_id = $1
    `;

    const params = [userId];
    let idx = 2;

    if (month)  { query += ` AND EXTRACT(MONTH FROM e.expense_date) = $${idx++}`; params.push(parseInt(month)); }
    if (year)   { query += ` AND EXTRACT(YEAR  FROM e.expense_date) = $${idx++}`; params.push(parseInt(year));  }
    if (status && status !== 'All') { query += ` AND e.status = $${idx++}`; params.push(status); }

    query += ` GROUP BY e.expense_id, u.user_name, u.user_name, u.user_name, ru.user_name, d.department_name, c.category_name ORDER BY e.created_at DESC`;

    const result = await pool.query(query, params);
    res.json({ success: true, data: result.rows });
  } catch (err) {
    console.error('/my-expenses error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─── GET /SubmitExpense/department-expenses-id/:departmentId ─────────────────
router.get('/department-expenses-id/:departmentId', authenticateToken, async (req, res) => {
  try {
    const { departmentId } = req.params;
    const { month, year, status } = req.query;

    let query = `
      SELECT
        e.expense_id    AS "expenseId",
        e.user_id       AS "userId",
        e.department_id AS "departmentId",
        e.bill_no       AS "billNo",
        e.approved_by   AS "approverId",
        e.month_of_expense AS "monthOfExpense",
        e.amount,
        e.expense_date  AS "expenseDate",
        e.particulars,
        e.status,
        e.workflow_status AS "workflowStatus",
        e.remark,
        e.rejection_reason AS "rejectionReason",
        e.finance_rejection_reason AS "financeRejectionReason",
        e.batch_reference_id AS "batchReferenceId",
        e.created_at    AS "createdAt",
        COALESCE(u.user_name, u.user_name || ' ' || u.user_name) AS "userName",
        d.department_name AS "departmentName",
        c.category_name   AS "categoryName",
        CASE WHEN EXISTS(
          SELECT 1 FROM expense_attachments ea2 WHERE ea2.expense_id = e.expense_id LIMIT 1
        ) THEN true ELSE false END AS "hasAttachments",
        COALESCE(
          json_agg(json_build_object(
            'attachment_id', ea.attachment_id,
            'file_name',     ea.file_name,
            'file_path',     ea.file_path,
            'content_type',  ea.content_type,
            'file_size',     ea.file_size
          )) FILTER (WHERE ea.attachment_id IS NOT NULL),
          '[]'
        ) AS attachments
      FROM expenses e
      LEFT JOIN users u  ON e.user_id       = u.user_id
      LEFT JOIN departments d ON e.department_id = d.department_id
      LEFT JOIN categories  c ON e.category_id   = c.category_id
      LEFT JOIN expense_attachments ea ON ea.expense_id = e.expense_id
      WHERE e.department_id = $1
    `;

    const params = [departmentId];
    let idx = 2;

    if (month)  { query += ` AND EXTRACT(MONTH FROM e.expense_date) = $${idx++}`; params.push(parseInt(month)); }
    if (year)   { query += ` AND EXTRACT(YEAR  FROM e.expense_date) = $${idx++}`; params.push(parseInt(year));  }
    if (status && status !== 'All') { query += ` AND e.status = $${idx++}`; params.push(status); }

    query += ` GROUP BY e.expense_id, u.user_name, d.department_name, c.category_name`;
    query += ` ORDER BY e.created_at DESC`;

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    console.error('/department-expenses-id error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─── GET /SubmitExpense/ManagerApprovers/:departmentId ────────────────────────
router.get('/ManagerApprovers/:departmentId', async (req, res) => {

  try {

    const { departmentId } = req.params;

    console.log("Department ID:", departmentId);

    const result = await pool.query(
      `
      SELECT 
        user_id,
        user_name
      FROM users
      WHERE department_id = $1
      AND role_id = 2
      `,
      [departmentId]
    );

    console.log("MANAGER RESULT:", result.rows);

    res.json({
      success: true,
      data: result.rows
    });

  } catch (err) {

    console.error("MANAGER ERROR:", err);

    res.status(500).json({
      success: false,
      message: err.message
    });

  }

});

// ─── PUT /SubmitExpense/update-status/:id ──────────────────────────────────────
router.put('/update-status/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    await pool.query(`UPDATE expenses SET status=$1, modified_on=NOW() WHERE expense_id=$2`, [status, id]);
    res.json({ success: true, message: 'Status updated' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─── PUT /SubmitExpense/update/:id ────────────────────────────────────────────
router.put('/update/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { bill_no, amount, expense_date, particulars, category_id, remark } = req.body;
    await pool.query(
      `UPDATE expenses SET bill_no=$1, amount=$2, expense_date=$3, particulars=$4, category_id=$5, remark=$6, modified_on=NOW() WHERE expense_id=$7`,
      [bill_no, amount, expense_date, particulars, category_id, remark, id]
    );
    res.json({ success: true, message: 'Expense updated' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─── PUT /SubmitExpense/update-with-files/:id ──────────────────────────────────
router.put('/update-with-files/:id', authenticateToken, upload.array('Files'), async (req, res) => {
  try {
    const { id } = req.params;
    const { bill_no, amount, expense_date, particulars, category_id, remark } = req.body;

    await pool.query(
      `UPDATE expenses SET bill_no=$1, amount=$2, expense_date=$3, particulars=$4, category_id=$5, remark=$6, modified_on=NOW() WHERE expense_id=$7`,
      [bill_no, amount, expense_date, particulars, category_id, remark, id]
    );

    if (req.files && req.files.length > 0) {
      const batchResult = await pool.query('SELECT batch_reference_id FROM expenses WHERE expense_id=$1', [id]);
      const batchId = batchResult.rows[0]?.batch_reference_id;
      for (const file of req.files) {
        await pool.query(
          `INSERT INTO expense_attachments (expense_id, file_path, file_name, content_type, file_size, batch_reference_id)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [id, file.path, file.originalname, file.mimetype, file.size, batchId]
        );
      }
    }

    res.json({ success: true, message: 'Expense updated with files' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─── DELETE /SubmitExpense/DeleteAttachment/:attachmentId ─────────────────────
router.delete('/DeleteAttachment/:attachmentId', authenticateToken, async (req, res) => {
  try {
    const { attachmentId } = req.params;
    await pool.query('DELETE FROM expense_attachments WHERE attachment_id=$1', [attachmentId]);
    res.json({ success: true, message: 'Attachment deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─── GET /SubmitExpense/my-expenses-admin ─────────────────────────────────────
router.get('/my-expenses-admin', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT e.*,
        COALESCE(u.user_name, u.user_name || ' ' || u.user_name) AS "userName",
        d.department_name AS "departmentName",
        c.category_name   AS "categoryName"
      FROM expenses e
      LEFT JOIN users u ON e.user_id = u.user_id
      LEFT JOIN departments d ON e.department_id = d.department_id
      LEFT JOIN categories c ON e.category_id = c.category_id
      ORDER BY e.created_at DESC
    `);
    res.json({ success: true, data: result.rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─── POST /SubmitExpense/forward-bulk-expenses ────────────────────────────────
router.post('/forward-bulk-expenses', authenticateToken, async (req, res) => {
  try {
    const { expenseIds, approverId, nextApproverId } = req.body;
    const targetApproverId = approverId || nextApproverId;
    if (!expenseIds || !Array.isArray(expenseIds)) {
      return res.status(400).json({ success: false, message: 'expenseIds required' });
    }

    let targetWorkflowStatus = null;
    let targetStatus = null;

    if (targetApproverId) {
      const userRes = await pool.query(`SELECT role_id FROM users WHERE user_id=$1`, [targetApproverId]);
      if (userRes.rows.length > 0) {
        const roleId = userRes.rows[0].role_id;
        if (roleId === 3) {
          targetWorkflowStatus = 3; // Finance L1
          targetStatus = 'Approved';
        } else if (roleId === 4) {
          targetWorkflowStatus = 8; // Finance L2
          targetStatus = 'Approved';
        } else if (roleId === 5) {
          targetWorkflowStatus = 9; // Finance L3
          targetStatus = 'Approved';
        } else if (roleId === 2) {
          targetWorkflowStatus = 1; // Manager
          targetStatus = 'Pending';
        }
      }
    }

    for (const id of expenseIds) {
      if (targetWorkflowStatus !== null && targetStatus !== null) {
        await pool.query(
          `UPDATE expenses 
           SET forwarded=true, workflow_status=$1, status=$2, approved_by=$3, modified_on=NOW() 
           WHERE expense_id=$4`,
          [targetWorkflowStatus, targetStatus, req.user.userId, id]
        );
      } else {
        await pool.query(`UPDATE expenses SET forwarded=true, modified_on=NOW() WHERE expense_id=$1`, [id]);
      }

      await pool.query(
        `INSERT INTO expense_workflow_history (expense_id, batch_reference_id, action_by, action_to, action_type, remarks)
         VALUES ($1, (SELECT batch_reference_id FROM expenses WHERE expense_id=$1), $2, $3, 'Forwarded', 'Forwarded to approver')`,
        [id, req.user.userId, targetApproverId || null]
      );
    }

    // Send real-time notification to the target approver
    if (targetApproverId && expenseIds.length > 0) {
      try {
        const expResult = await pool.query(
          `SELECT e.month_of_expense, u.user_name, d.department_name
           FROM expenses e
           LEFT JOIN users u ON e.user_id = u.user_id
           LEFT JOIN departments d ON e.department_id = d.department_id
           WHERE e.expense_id = $1`,
          [expenseIds[0]]
        );
        if (expResult.rows.length > 0) {
          const { month_of_expense: month, user_name: userName, department_name: deptName } = expResult.rows[0];
          
          let title = 'Imprest Claim Pending Review';
          let message = `An imprest request from ${userName} (${deptName}) for ${month} is pending your approval.`;
          let type = 'FINANCE_PENDING';
          
          if (targetWorkflowStatus === 1) {
            title = 'Imprest Claim Forwarded';
            message = `An imprest request from ${userName} has been forwarded to you for approval.`;
            type = 'EXPENSE_SUBMITTED';
          }

          const notification = await notificationService.createNotification(
            targetApproverId, title, message, type, expenseIds[0]
          );

          if (global.notificationSocket) {
            global.notificationSocket.sendToUser(targetApproverId, 'new_notification', notification);
            global.notificationSocket.sendToUser(targetApproverId, 'finance_refresh', { type: 'new_pending' });
          }
        }
      } catch (notifErr) {
        console.error("Error creating forwarding notification:", notifErr);
      }
    }

    res.json({ success: true, message: 'Expenses forwarded successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
