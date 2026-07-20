const pool = require('../config/database');

class UserRepository {
  // Find user by email
//   async findByEmail(email) {
   
//     const query = `
//       SELECT u.*, r.role_name as role_name
//       FROM users u
//       LEFT JOIN roles r ON u.role_id = r.role_id
//       WHERE u.email = $1
//     `;

//     // console.log("result",query);
//     const result = await pool.quer y(query, [email]);
// console.log("Query result:", result);
// console.log("Rows:", result.rows);
// console.log("First user:", result.rows[0]);
//     return result.rows[0];
//   }
  async findByEmail(email) {
  try {
    console.log("Email received:", email);

    const query = `
      SELECT u.*, r.role_name as role_name
      FROM users u
      LEFT JOIN roles r ON u.role_id = r.role_id
      WHERE u.email = $1
    `;

    const result = await pool.query(query, [email]);

    console.log("Rows:", result.rows);

    return result.rows[0];

  } catch (error) {
    console.error("DB ERROR:", error); 
    throw error;
  }
}

  // Find user by ID
  async findById(userId) {
    const query = `
      SELECT u.*, r.role_name as role_name
      FROM users u
      LEFT JOIN roles r ON u.role_id = r.role_id
      WHERE u.user_id = $1
    `;
    const result = await pool.query(query, [userId]);
    return result.rows[0];
  }

  // Create new user
  async create(userData) {
    const { email, password_hash, userName, role_id, department_id } = userData;
   console.log("userData",userData);
   
    const query = `
      INSERT INTO users (email, password, user_name, role_id, department_id, created_at)
      VALUES ($1, $2, $3, $4, $5, NOW())
      RETURNING *
    `;
    const values = [email, password_hash, userName, role_id, department_id];
    const result = await pool.query(query, values);
    return result.rows[0];
  }

  // Update user
  async update(userId, updateData) {
    const fields = [];
    const values = [];
    let paramIndex = 1;

    Object.keys(updateData).forEach(key => {
      fields.push(`${key} = $${paramIndex}`);
      values.push(updateData[key]);
      paramIndex++;
    });

    values.push(userId);

    const query = `
      UPDATE users
      SET ${fields.join(', ')}, updated_at = NOW()
      WHERE user_id = $${paramIndex}
      RETURNING *
    `;

    const result = await pool.query(query, values);
    return result.rows[0];
  }

  // Get all users (for admin)
  async findAll() {
    const query = `
      SELECT u.*, r.role_name as role_name, d.department_name
      FROM users u
      LEFT JOIN roles r ON u.role_id = r.role_id
      LEFT JOIN departments d ON u.department_id = d.department_id
      ORDER BY u.created_at DESC
    `;
    const result = await pool.query(query);
    return result.rows;
  }
}

module.exports = new UserRepository();