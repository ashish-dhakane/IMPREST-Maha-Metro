const express = require('express');
const router = express.Router();

const {
  submitExpense,
  submitExpenseDraft,
  getExpenseWithAttachments,
  getUserExpenseWithAttachments,
  getBalance,
  saveBalance,
  submitSelectedExpenses,
  getForwardedExpenses,
  rejectExpenses,
  approveExpenses,
  financeApproveExpense,
  financeRejectExpense,
  financeApproveBatch,
  getExpensesGroupedByBatch,
  getDepartmentsWithPendingCount,
  getDepartmentExpenses,
} = require('../controllers/expense.controller');

const { authenticateToken } = require('../middlewares/authMiddleware');
const upload = require('../middlewares/upload');

// Role guard: blocks managers from saving drafts
const blockManagerDraft = (req, res, next) => {
  if (req.user && req.user.role === 'Manager') {
    return res.status(403).json({ success: false, message: 'Managers cannot save expense drafts.' });
  }
  next();
};

// Finance role guard
const requireFinance = (req, res, next) => {
  const role = (req.user?.role || '').toLowerCase();
  if (!['finance', 'finance 1', 'finance 2', 'finance 3', 'finance1', 'finance2', 'finance3'].includes(role)) {
    return res.status(403).json({ success: false, message: 'Finance access required.' });
  }
  next();
};

// =========================
// SUBMIT EXPENSE
// =========================
router.post(
  '/submitExpense',
  authenticateToken,
  upload.any(),
  (req, res, next) => { console.log("MULTER HIT", req.files?.map(f => f.fieldname)); next(); },
  submitExpense
);

// =========================
// SUBMIT DRAFT (users only)
// =========================
router.post(
  '/submitExpenseDraft',
  authenticateToken,
  blockManagerDraft,
  upload.any(),
  (req, res, next) => { console.log("MULTER HIT", req.files?.map(f => f.fieldname)); next(); },
  submitExpenseDraft
);

// =========================
// GET EXPENSE WITH ATTACHMENTS
// =========================
router.get('/get-expense-with-attachments/:id', authenticateToken, getExpenseWithAttachments);

// =========================
// GET/SAVE BALANCE
// =========================
router.get('/get-balance', authenticateToken, getBalance);
router.post('/save-balance', authenticateToken, saveBalance);

// =========================
// USER EXPENSES WITH ATTACHMENTS
// =========================
router.get('/users-expenses-with-attachments', authenticateToken, getUserExpenseWithAttachments);

// =========================
// SUBMIT SELECTED EXPENSES
// =========================
router.post('/submit-selected-expenses', authenticateToken, submitSelectedExpenses);

// =========================
// FORWARDED TO ME (Manager)
// =========================
router.get('/forwarded-to-me', authenticateToken, getForwardedExpenses);

// =========================
// CHECK IF USER ALREADY SUBMITTED OR HAS DRAFT THIS MONTH
// =========================
router.get('/check-my-submission', authenticateToken, async (req, res) => {
  try {
    const pool = require('../config/database');
    const userId = req.user.userId;
    const now = new Date();
    const monthOfExpense = now.toLocaleString('en-US', { month: 'long', year: 'numeric' });

    // 1. Check for a real (non-draft) submission this month
const departmentId = req.user.departmentId;

const submittedResult = await pool.query(
  `SELECT expense_id FROM expenses 
   WHERE department_id = $1 
     AND LOWER(month_of_expense) = LOWER($2) 
     AND workflow_status NOT IN (0, 10) 
     AND status NOT IN ('Draft', 'Correction Needed') 
   LIMIT 1`,
  [departmentId, monthOfExpense]
);

    if (submittedResult.rows.length > 0) {
      return res.json({ alreadySubmitted: true, hasDraft: false, draftBatchId: null });
    }

    // 2. Check for a draft this month
    const draftResult = await pool.query(
      `SELECT DISTINCT batch_reference_id FROM expenses 
       WHERE user_id = $1 
         AND LOWER(month_of_expense) = LOWER($2) 
         AND workflow_status = 0 
         AND status IN ('Draft', 'Pending') 
       LIMIT 1`,
      [userId, monthOfExpense]
    );

    if (draftResult.rows.length > 0) {
      return res.json({
        alreadySubmitted: false,
        hasDraft: true,
        draftBatchId: draftResult.rows[0].batch_reference_id,
      });
    }

    // 3. Nothing — free to create
    return res.json({ alreadySubmitted: false, hasDraft: false, draftBatchId: null });
  } catch (err) {
    console.error('check-my-submission error:', err);
    res.status(500).json({ alreadySubmitted: false, hasDraft: false, draftBatchId: null });
  }
});

// =========================
// DEPARTMENT EXPENSES
// =========================
router.get('/department-expenses', authenticateToken, getDepartmentExpenses);

// =========================
// MANAGER: REJECT EXPENSES
// =========================
router.post('/reject-expenses', authenticateToken, rejectExpenses);

// =========================
// MANAGER: APPROVE EXPENSES → Finance
// =========================
router.post('/approve-expenses', authenticateToken, approveExpenses);

// =========================
// FINANCE: APPROVE INDIVIDUAL EXPENSE
// =========================
router.post('/finance/approve/:expenseId', authenticateToken, financeApproveExpense);

// =========================
// FINANCE: REJECT INDIVIDUAL EXPENSE
// =========================
router.post('/finance/reject/:expenseId', authenticateToken, financeRejectExpense);

// =========================
// FINANCE: APPROVE ENTIRE BATCH
// =========================
router.post('/finance/approve-batch', authenticateToken, financeApproveBatch);

// =========================
// FINANCE: GET EXPENSES GROUPED BY BATCH
// =========================
router.get('/finance/grouped', authenticateToken, getExpensesGroupedByBatch);

// =========================
// FINANCE: DEPARTMENTS WITH PENDING COUNT
// =========================
router.get('/finance/departments-pending', authenticateToken, getDepartmentsWithPendingCount);

const financeAnalyticsHandler = require('../controllers/financeAnalyticsController');
router.get('/finance/analytics', authenticateToken, financeAnalyticsHandler);

module.exports = router;