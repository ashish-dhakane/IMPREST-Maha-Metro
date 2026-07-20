/**
 * Workflow routes — covers all /api/Workflow/* paths
 */
const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { authenticateToken } = require('../middlewares/authMiddleware');
const notificationService = require('../services/notificationService');

// ─── PUT /Workflow/update-workflow/:expenseId ─────────────────────────────────
router.put('/update-workflow/:expenseId', authenticateToken, async (req, res) => {
  try {
    const { expenseId } = req.params;
    const { status, remarks } = req.body;
    const user = req.user;

    if (status === undefined || status === null) {
      return res.status(400).json({ success: false, message: 'status required' });
    }

    const targetStatus = parseInt(status, 10);

    // Store rejections (5, 7) and correction requests (10) as 10 (Correction Needed)
    const storedWorkflowStatus = (targetStatus === 5 || targetStatus === 7 || targetStatus === 10) ? 10 : targetStatus;

    // Update expense workflow status
    await pool.query(
      `UPDATE expenses SET workflow_status=$1, modified_on=NOW() WHERE expense_id=$2`,
      [storedWorkflowStatus, expenseId]
    );

    // Set general status text based on workflow_status
    let statusText = 'Pending';
    if (storedWorkflowStatus === 4) statusText = 'Approved';
    else if (storedWorkflowStatus === 10) statusText = 'Correction Needed';

    await pool.query(
      `UPDATE expenses SET status=$1 WHERE expense_id=$2`,
      [statusText, expenseId]
    );

    // Build history action type
    let actionType = `Workflow_${targetStatus}`;
    if (targetStatus === 1) actionType = 'Submitted';
    else if (targetStatus === 3) actionType = 'Manager_Approved';
    else if (targetStatus === 8) actionType = 'Finance_L1_Approved';
    else if (targetStatus === 9) actionType = 'Finance_L2_Approved';
    else if (targetStatus === 11) actionType = 'Finance_L3_Approved';
    else if (targetStatus === 4) actionType = 'Final_Approved';
    else if (targetStatus === 5) actionType = 'Finance_Rejected';
    else if (targetStatus === 7) actionType = 'Manager_Rejected';
    else if (targetStatus === 10) actionType = 'Correction_Requested';

    await pool.query(
      `INSERT INTO expense_workflow_history (expense_id, batch_reference_id, action_by, action_to, action_type, remarks)
       VALUES ($1, (SELECT batch_reference_id FROM expenses WHERE expense_id=$1), $2, NULL, $3, $4)`,
      [expenseId, user.userId, actionType, remarks || '']
    );

    // Get expense details and owner
    const expResult = await pool.query(
      `SELECT e.user_id, e.month_of_expense, e.department_id,
              COALESCE(u.user_name, 'Approver') AS actor_name,
              u2.user_id AS owner_id
       FROM expenses e
       LEFT JOIN users u  ON u.user_id  = $2
       LEFT JOIN users u2 ON u2.user_id = e.user_id
       WHERE e.expense_id = $1`,
      [expenseId, user.userId]
    );

    if (expResult.rows.length > 0) {
      const { user_id: ownerId, month_of_expense: month, actor_name, department_id: deptId } = expResult.rows[0];

      let title = '', message = '', type = '';

      if (targetStatus === 4) {
        title = 'Approved Successfully';
        message = `Your imprest request for ${month} has been fully approved. Remarks: ${remarks || 'Approved'}`;
        type = 'FINANCE_APPROVED';
      } else if (targetStatus === 5 || targetStatus === 7) {
        title = 'Imprest Request Rejected';
        message = `Your imprest request for ${month} has been rejected by ${actor_name}. Reason: ${remarks || 'Not specified'}`;
        type = 'FINANCE_REJECTED';
      } else if (targetStatus === 10) {
        title = 'Correction Needed';
        message = `Your imprest request for ${month} requires correction. Comments: ${remarks || 'Please edit and resubmit'}`;
        type = 'CORRECTION_NEEDED';
      } else if (targetStatus === 3) {
        title = 'Approved by Manager';
        message = `Your imprest request for ${month} has been approved by your Manager and is now pending with Finance L1.`;
        type = 'MANAGER_APPROVED';
      } else if (targetStatus === 8) {
        title = 'Approved by Finance L1';
        message = `Your imprest request for ${month} has been approved by Finance L1 and forwarded to Finance L2.`;
        type = 'FINANCE_PENDING';
      } else if (targetStatus === 9) {
        title = 'Approved by Finance L2';
        message = `Your imprest request for ${month} has been approved by Finance L2 and forwarded to Finance L3.`;
        type = 'FINANCE_PENDING';
      } else if (targetStatus === 11) {
        title = 'Approved by Finance L3';
        message = `Your imprest request for ${month} has been approved by Finance L3 and forwarded for Final Approval.`;
        type = 'FINANCE_PENDING';
      }

      // Notify the original requester
      if (title && ownerId) {
        const notification = await notificationService.createNotification(
          ownerId, title, message, type, parseInt(expenseId)
        );
        if (global.notificationSocket) {
          global.notificationSocket.sendToUser(ownerId, 'new_notification', notification);
          global.notificationSocket.sendToUser(ownerId, 'expense_status_updated', {
            expenseId: parseInt(expenseId), status: storedWorkflowStatus, remarks
          });
        }
      }

      // Notify the next level role users
      let nextRoles = [];
      if (targetStatus === 1 || targetStatus === 2) {
        // Manager level
        const managers = await pool.query(
          `SELECT user_id FROM users WHERE role_id = 2 AND department_id = $1`,
          [deptId]
        );
        for (const m of managers.rows) {
          const fn = await notificationService.createNotification(
            m.user_id, 'New Imprest Pending Review',
            `A new imprest request for ${month} from ${actor_name} is pending your approval.`,
            'EXPENSE_SUBMITTED', parseInt(expenseId)
          );
          if (global.notificationSocket) {
            global.notificationSocket.sendToUser(m.user_id, 'new_notification', fn);
          }
        }
      } else if (targetStatus === 3) {
        // Finance L1 level
        nextRoles = ['finance l1', 'finance'];
      } else if (targetStatus === 8) {
        // Finance L2 level
        nextRoles = ['finance l2'];
      } else if (targetStatus === 9) {
        // Finance L3 level / Final Approval level
        nextRoles = ['finance l3', 'final approval'];
      } else if (targetStatus === 11) {
        // Final Approval level
        nextRoles = ['final approval'];
      }

      if (nextRoles.length > 0) {
        const targetUsers = await pool.query(
          `SELECT user_id FROM users u
           LEFT JOIN roles r ON u.role_id = r.role_id
           WHERE LOWER(r.role_name) = ANY($1::text[]) OR LOWER(u.role::text) = ANY($1::text[])`,
          [nextRoles]
        );
        for (const tu of targetUsers.rows) {
          const fn = await notificationService.createNotification(
            tu.user_id, 'New Imprest Pending Review',
            `A new imprest request for ${month} is pending your approval at the next workflow stage.`,
            'FINANCE_PENDING', parseInt(expenseId)
          );
          if (global.notificationSocket) {
            global.notificationSocket.sendToUser(tu.user_id, 'new_notification', fn);
            global.notificationSocket.sendToUser(tu.user_id, 'finance_refresh', { type: 'new_pending' });
          }
        }
      }
    }

    res.json({ success: true, message: 'Workflow status updated successfully' });
  } catch (err) {
    console.error('/update-workflow error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─── POST /Workflow/update-status-selected ────────────────────────────────────
router.post('/update-status-selected', authenticateToken, async (req, res) => {
  try {
    const { expenseIds, status } = req.body;
    if (!expenseIds || !Array.isArray(expenseIds)) {
      return res.status(400).json({ success: false, message: 'expenseIds required' });
    }
    const targetStatus = parseInt(status, 10);
    for (const id of expenseIds) {
      await pool.query(`UPDATE expenses SET workflow_status=$1, modified_on=NOW() WHERE expense_id=$2`, [targetStatus, id]);
    }
    res.json({ success: true, message: `Updated ${expenseIds.length} expenses` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─── GET /Workflow/check-forward-status ───────────────────────────────────────
router.get('/check-forward-status', authenticateToken, async (req, res) => {
  try {
    const { expenseId } = req.query;
    const result = await pool.query(
      `SELECT h.action_type AS "actionType", h.remarks, h.created_at AS "actionDate", u.user_name AS "actionByName"
       FROM expense_workflow_history h
       LEFT JOIN users u ON h.action_by = u.user_id
       WHERE h.expense_id=$1 
       ORDER BY h.history_id ASC`,
      [expenseId]
    );
    res.json({ success: true, data: result.rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─── Bulk workflow status update for Finance ──────────────────────────────────
router.put('/update-bulk-status', authenticateToken, async (req, res) => {
  try {
    const { expenseIds, status, remarks } = req.body;
    if (!expenseIds || !Array.isArray(expenseIds)) {
      return res.status(400).json({ success: false, message: 'expenseIds required' });
    }
    const targetStatus = parseInt(status, 10);
    for (const id of expenseIds) {
      await pool.query(`UPDATE expenses SET workflow_status=$1, modified_on=NOW() WHERE expense_id=$2`, [targetStatus, id]);
      await pool.query(
        `INSERT INTO expense_workflow_history (expense_id, batch_reference_id, action_by, action_to, action_type, remarks)
         VALUES ($1, (SELECT batch_reference_id FROM expenses WHERE expense_id=$1), $2, NULL, $3, $4)`,
        [id, req.user.userId, `Bulk_Workflow_${targetStatus}`, remarks || '']
      );
    }
    res.json({ success: true, message: `Bulk updated ${expenseIds.length} expenses` });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─── POST /Workflow/resubmit/:expenseId ───────────────────────────────────────
router.post('/resubmit/:expenseId', authenticateToken, async (req, res) => {
  try {
    const { expenseId } = req.params;
    const { remarks } = req.body;
    const user = req.user;

    // Reset status to 1 (Pending Manager Approval)
    await pool.query(
      `UPDATE expenses 
       SET workflow_status = 1, status = 'Submitted', rejection_reason = NULL, finance_rejection_reason = NULL, modified_on = NOW() 
       WHERE expense_id = $1 AND user_id = $2`,
      [expenseId, user.userId]
    );

    await pool.query(
      `INSERT INTO expense_workflow_history (expense_id, batch_reference_id, action_by, action_to, action_type, remarks)
       VALUES ($1, (SELECT batch_reference_id FROM expenses WHERE expense_id=$1), $2, NULL, 'Resubmitted', $3)`,
      [expenseId, user.userId, remarks || 'Resubmitted after correction']
    );

    // Notify manager
    const expResult = await pool.query(
      `SELECT e.month_of_expense, e.department_id, u.user_name
       FROM expenses e
       LEFT JOIN users u ON e.user_id = u.user_id
       WHERE e.expense_id = $1`,
      [expenseId]
    );
    if (expResult.rows.length > 0) {
      const { month_of_expense: month, department_id: deptId, user_name: userName } = expResult.rows[0];
      const managers = await pool.query(
        `SELECT user_id FROM users WHERE role_id = 2 AND department_id = $1`,
        [deptId]
      );
      for (const m of managers.rows) {
        const notif = await notificationService.createNotification(
          m.user_id,
          'Expense Resubmitted',
          `An imprest request for ${month} has been resubmitted by ${userName} and is pending your review.`,
          'EXPENSE_SUBMITTED',
          parseInt(expenseId)
        );
        if (global.notificationSocket) {
          global.notificationSocket.sendToUser(m.user_id, 'new_notification', notif);
        }
      }
    }

    res.json({ success: true, message: 'Expense resubmitted successfully' });
  } catch (err) {
    console.error('Resubmit error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
