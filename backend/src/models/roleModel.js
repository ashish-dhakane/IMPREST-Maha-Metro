const pool  = require('../config/database');
class RoleModel {
    // Get all roles
    async getAllRoles() {
        const query = 'SELECT role_id, role_name FROM roles ORDER BY role_name';
        const result = await pool.query(query);
        return result.rows;
    }   
}

module.exports = new RoleModel();