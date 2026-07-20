/**
 * financeAnalyticsController.js
 *
 * Handles GET /api/expenses/finance/analytics
 *
 * Returns:
 *  - Summary counts: approved, rejected, correction, pending, total
 *  - Department-wise breakdown
 *  - Action audit rows: who approved/rejected/corrected, timestamps, user name, dept name
 *
 * Supports query params:
 *  - month (1-12)
 *  - year  (e.g. 2025)
 *  - departmentId (optional filter)
 *  - status  (optional: approved|rejected|correction|pending)
 *  - search  (optional: matches user name or dept name)
 */

const pool = require('../config/database');

module.exports = async function financeAnalyticsHandler(req, res) {
    try {
        const { month, year, departmentId, status, search, financeLevel } = req.query;


        // ── Build base date filter params ─────────────────────────
        const params = [];
        let idx = 1;
        let dateClause = '';

        if (month) {
            dateClause += ` AND EXTRACT(MONTH FROM e.expense_date) = $${idx++}
`;
            params.push(parseInt(month));
        }
        if (year) {
            dateClause += ` AND EXTRACT(YEAR FROM e.expense_date) = $${idx++}`;
            params.push(parseInt(year));
        }
        if (departmentId) {
            dateClause += ` AND e.department_id = $${idx++}`;
            params.push(parseInt(departmentId));
        }

        // ── 1. Summary counts ─────────────────────────────────────
const summaryQuery = `
      SELECT
        COUNT(*) FILTER (WHERE e.workflow_status IN (3,11))        AS pending,
        COUNT(*) FILTER (WHERE e.workflow_status IN (4,8,9))       AS approved,
        COUNT(*) FILTER (WHERE e.workflow_status IN (5,7))         AS rejected,
        COUNT(*) FILTER (WHERE e.workflow_status = 10)             AS correction,
        COUNT(*)                                                    AS total
      FROM expenses e
      WHERE e.workflow_status IN (3,4,5,7,8,9,10,11)
      ${dateClause}
    `;
        const summaryResult = await pool.query(summaryQuery, params);
        const summary = summaryResult.rows[0];

        // ── 2. Department-wise breakdown ──────────────────────────
        const deptQuery = `
      SELECT
        d.department_id   AS "departmentId",
        d.department_name AS "departmentName",
        COUNT(*) FILTER (WHERE e.workflow_status IN (3,8,9,11)) AS pending,
        COUNT(*) FILTER (WHERE e.workflow_status = 4)           AS approved,
        COUNT(*) FILTER (WHERE e.workflow_status IN (5,7))      AS rejected,
        COUNT(*) FILTER (WHERE e.workflow_status = 10)          AS correction,
        COUNT(*)                                                 AS total,
        COALESCE(SUM(e.amount) FILTER (WHERE e.workflow_status IN (4, 8, 9)), 0) AS "approvedAmount"
      FROM departments d
      LEFT JOIN expenses e ON e.department_id = d.department_id
        AND e.workflow_status IN (3,4,5,7,8,9,10,11)
        ${dateClause.replace(/e\.department_id = \$\d+/g, '1=1')}
      GROUP BY d.department_id, d.department_name
      ORDER BY total DESC
    `;
        // Re-build params without departmentId for dept breakdown (we show all depts)
        const deptParams = params.filter((_, i) => {
            // Remove departmentId param for this query
            const paramIdxOfDept = departmentId ? params.indexOf(parseInt(departmentId)) : -1;
            return i !== paramIdxOfDept;
        });

        // Simpler approach: rebuild query cleanly
        let deptParams2 = [];
        let deptIdx = 1;
        let deptDateClause = '';
        if (month) { deptDateClause += ` AND EXTRACT(MONTH FROM e.created_at) = $${deptIdx++}`; deptParams2.push(parseInt(month)); }
        if (year) { deptDateClause += ` AND EXTRACT(YEAR FROM e.created_at) = $${deptIdx++}`; deptParams2.push(parseInt(year)); }

        const deptQuery2 = `
      SELECT
        d.department_id   AS "departmentId",
        d.department_name AS "departmentName",
        COUNT(*) FILTER (WHERE e.workflow_status IN (3,8,9,11)) AS pending,
        COUNT(*) FILTER (WHERE e.workflow_status = 4)           AS approved,
        COUNT(*) FILTER (WHERE e.workflow_status IN (5,7))      AS rejected,
        COUNT(*) FILTER (WHERE e.workflow_status = 10)          AS correction,
        COUNT(*)                                                 AS total,
        COALESCE(SUM(e.amount) FILTER (WHERE e.workflow_status IN (4, 8, 9)), 0) AS "approvedAmount"
      FROM departments d
      LEFT JOIN expenses e ON e.department_id = d.department_id
        AND e.workflow_status IN (3,4,5,7,8,9,10,11)
        ${deptDateClause}
      GROUP BY d.department_id, d.department_name
      ORDER BY total DESC
    `;
        const deptResult = await pool.query(deptQuery2, deptParams2);

        // ── 3. Action audit rows ──────────────────────────────────
        // Join workflow history with expenses, users, departments
        // Returns: who did the action, on which expense, dept, user, timestamp
        let auditParams = [];
        let auditIdx = 1;
        let auditWhere = `
      WHERE h.action_type IN (
        'Final_Approved','Finance_L1_Approved','Finance_L2_Approved','Finance_L3_Approved',
        'Finance_Rejected','Manager_Rejected','Correction_Requested',
        'Manager_Correction_Requested','Finance_Correction_Requested','Resubmitted'
      )
    `;

        if (month) {
            auditWhere += ` AND EXTRACT(MONTH FROM e.created_at) = $${auditIdx++}`;
            auditParams.push(parseInt(month));
        }
        if (year) {
            auditWhere += ` AND EXTRACT(YEAR FROM e.created_at) = $${auditIdx++}`;
            auditParams.push(parseInt(year));
        }
        if (departmentId) {
            auditWhere += ` AND e.department_id = $${auditIdx++}`;
            auditParams.push(parseInt(departmentId));
        }
// Filter by finance level — maps to workflow_status ranges
// L1 sees workflow_status=3, L2 sees 8, L3 sees 9
if (financeLevel) {
  const levelStatusMap = { '1': 3, '2': 8, '3': 9 };
  const targetStatus = levelStatusMap[financeLevel];
  if (targetStatus) {
    auditWhere += ` AND e.workflow_status >= $${auditIdx++}`;
    auditParams.push(targetStatus);
  }
}
        // Status filter maps to action_type groups
        if (status && status !== 'All') {
            if (status === 'approved') {
                auditWhere += ` AND h.action_type IN ('Final_Approved','Finance_L1_Approved','Finance_L2_Approved','Finance_L3_Approved','Manager_Approved')`;
            } else if (status === 'rejected') {
                auditWhere += ` AND h.action_type IN ('Finance_Rejected','Manager_Rejected')`;
            } else if (status === 'correction') {
                auditWhere += ` AND h.action_type IN ('Correction_Requested','Manager_Correction_Requested','Finance_Correction_Requested')`;
            } else if (status === 'pending') {
                auditWhere += ` AND h.action_type IN ('Submitted','Resubmitted')`;
            }
        }

        // Search filter
        if (search && search.trim()) {
            auditWhere += ` AND (
        LOWER(requester.user_name) LIKE $${auditIdx} OR
        LOWER(actor.user_name)     LIKE $${auditIdx} OR
        LOWER(d.department_name)   LIKE $${auditIdx}
      )`;
            auditParams.push(`%${search.trim().toLowerCase()}%`);
            auditIdx++;
        }

        const auditQuery = `
      SELECT
        h.history_id       AS "historyId",
        h.expense_id       AS "expenseId",
        h.action_type      AS "actionType",
        h.remarks          AS "remarks",
        h.created_at       AS "actionDate",
        actor.user_name    AS "actionByName",
        actor.user_id      AS "actionById",
        requester.user_name AS "userName",
        requester.user_id   AS "userId",
        d.department_name   AS "departmentName",
        d.department_id     AS "departmentId",
        e.amount,
        e.particulars,
        e.workflow_status   AS "workflowStatus",
        e.batch_reference_id AS "batchReferenceId",
        e.correction_reason AS "correctionReason"
      FROM expense_workflow_history h
      JOIN expenses e          ON h.expense_id = e.expense_id
      LEFT JOIN users actor    ON h.action_by  = actor.user_id
      LEFT JOIN users requester ON e.user_id   = requester.user_id
      LEFT JOIN departments d  ON e.department_id = d.department_id
      ${auditWhere}
      ORDER BY h.created_at DESC
      LIMIT 500
    `;

        const auditResult = await pool.query(auditQuery, auditParams);

        // ── Response ──────────────────────────────────────────────
        res.json({
            success: true,
            data: {
                summary: {
                    total: parseInt(summary.total) || 0,
                    approved: parseInt(summary.approved) || 0,
                    rejected: parseInt(summary.rejected) || 0,
                    correction: parseInt(summary.correction) || 0,
                    pending: parseInt(summary.pending) || 0,
                },
                departmentBreakdown: deptResult.rows.map(r => ({
                    departmentId: r.departmentId,
                    departmentName: r.departmentName,
                    total: parseInt(r.total) || 0,
                    approved: parseInt(r.approved) || 0,
                    rejected: parseInt(r.rejected) || 0,
                    correction: parseInt(r.correction) || 0,
                    pending: parseInt(r.pending) || 0,
                    approvedAmount: parseFloat(r.approvedAmount) || 0,
                })),
                auditLog: auditResult.rows,
            }
        });
    } catch (err) {
        console.error('financeAnalyticsHandler error:', err);
        res.status(500).json({ success: false, message: err.message });
    }
};