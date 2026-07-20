require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  user: 'postgres',              // 👈 your pg user
  password: 'Pass@123',      
  host: 'localhost',
  database: 'imprestdb',         
  port: 5432,
});

pool.connect()
  .then(() => console.log('✅ PostgreSQL Connected'))
  .catch(err => {
    console.error('❌ DB Connection Failed:', err.message);
    process.exit(1);
  });

module.exports = pool;