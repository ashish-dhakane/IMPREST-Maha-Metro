const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, 'backend', '.env') });

const pool = require('./backend/src/config/database');

async function main() {
  try {
    const migrationPath = path.join(__dirname, 'backend', 'migration_enterprise_workflow.sql');
    const sql = fs.readFileSync(migrationPath, 'utf8');
    
    console.log('Running migration_enterprise_workflow.sql...');
    await pool.query(sql);
    console.log('✅ Migration completed successfully!');
  } catch (err) {
    console.error('❌ Error executing database migration:', err);
  } finally {
    await pool.end();
  }
}

main();
