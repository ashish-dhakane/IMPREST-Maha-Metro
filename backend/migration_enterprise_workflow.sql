-- Enterprise Workflow Migration Script
-- Run this on your PostgreSQL database

-- 1. Rename existing 'Finance' role (role_id 3) to 'Finance L1'
UPDATE roles SET role_name = 'Finance L1' WHERE role_id = 3 OR LOWER(role_name) = 'finance';

-- 2. Insert new enterprise roles if they do not exist
INSERT INTO roles (role_id, role_name, is_active, created_at)
VALUES 
  (4, 'Finance L2', true, NOW()),
  (5, 'Finance L3', true, NOW()),
  (6, 'Final Approval', true, NOW())
ON CONFLICT (role_id) 
DO UPDATE SET role_name = EXCLUDED.role_name, is_active = EXCLUDED.is_active;

-- Adjust roles sequence if necessary
SELECT setval(pg_get_serial_sequence('roles', 'role_id'), COALESCE(MAX(role_id), 1)) FROM roles;

-- 3. Create the 'messages' table for the Chat with Manager feature
CREATE TABLE IF NOT EXISTS messages (
  message_id SERIAL PRIMARY KEY,
  sender_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  receiver_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  message_text TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexing for chat history performance
CREATE INDEX IF NOT EXISTS idx_messages_sender_receiver ON messages (sender_id, receiver_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages (created_at DESC);
