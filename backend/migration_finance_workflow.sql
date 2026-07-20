-- Migration: Finance Workflow Enhancements
-- Run this on your PostgreSQL database

-- 1. Add rejection_reason to expenses table if not exists
ALTER TABLE expenses ADD COLUMN IF NOT EXISTS rejection_reason TEXT;

-- 2. Add rejected_by to track who rejected
ALTER TABLE expenses ADD COLUMN IF NOT EXISTS rejected_by INTEGER REFERENCES users(user_id);

-- 3. Add finance_approved_by to track which finance user approved
ALTER TABLE expenses ADD COLUMN IF NOT EXISTS finance_approved_by INTEGER REFERENCES users(user_id);

-- 4. Add finance_rejection_reason
ALTER TABLE expenses ADD COLUMN IF NOT EXISTS finance_rejection_reason TEXT;

-- 5. Ensure workflow_status column exists with default
ALTER TABLE expenses ALTER COLUMN workflow_status SET DEFAULT 0;

-- 6. Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_expenses_workflow_status ON expenses(workflow_status);
CREATE INDEX IF NOT EXISTS idx_expenses_department_status ON expenses(department_id, workflow_status);
CREATE INDEX IF NOT EXISTS idx_expenses_batch_reference ON expenses(batch_reference_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON notifications(user_id, is_read);

-- 7. Add user_name column to users if needed (some queries use it)
-- ALTER TABLE users ADD COLUMN IF NOT EXISTS user_name TEXT;
-- UPDATE users SET user_name = user_name || ' ' || user_name WHERE user_name IS NULL;
