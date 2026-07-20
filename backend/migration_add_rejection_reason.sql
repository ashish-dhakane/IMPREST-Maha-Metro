-- Run this SQL on your PostgreSQL database before deploying the updated code.
-- Adds rejection_reason column to the expenses table.

ALTER TABLE expenses
  ADD COLUMN IF NOT EXISTS rejection_reason TEXT DEFAULT NULL;

-- Optional: verify
-- SELECT column_name FROM information_schema.columns
-- WHERE table_name = 'expenses' AND column_name = 'rejection_reason';
