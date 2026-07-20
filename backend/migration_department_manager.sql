-- Migration: Add department manager assignment
-- This migration adds a manager_id column to departments table to enforce one-to-one manager assignment

-- 1. Add manager_id column to departments table
ALTER TABLE departments
ADD COLUMN manager_id INTEGER REFERENCES users(user_id) ON DELETE SET NULL;

-- 2. Add index for faster lookups
CREATE INDEX idx_departments_manager_id ON departments(manager_id);

-- 3. Create unique index (works on all PostgreSQL versions)
-- This ensures each manager can only be assigned to one department
CREATE UNIQUE INDEX idx_unique_manager_dept ON departments(manager_id) WHERE manager_id IS NOT NULL;
