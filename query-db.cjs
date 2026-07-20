const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, 'backend', '.env') });

const pool = require('./backend/src/config/database');

async function main() {
  try {
    const roles = await pool.query('SELECT * FROM roles');
    console.log('=== ROLES ===');
    console.log(roles.rows);

    const users = await pool.query('SELECT user_id, user_name, email, role_id, department_id FROM users LIMIT 10');
    console.log('=== USERS ===');
    console.log(users.rows);

    const tables = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
    `);
    console.log('=== TABLES ===');
    console.log(tables.rows.map(t => t.table_name));

    const expensesCols = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'expenses'
    `);
    console.log('=== EXPENSES COLUMNS ===');
    console.log(expensesCols.rows);
  } catch (err) {
    console.error('Error running diagnostic queries:', err);
  } finally {
    await pool.end();
  }
}

main();
