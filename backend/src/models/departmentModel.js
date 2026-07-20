const pool  = require('../config/database');
class DepartmentModel {
    // Get all departments 
    async getAllDepartments() {
        const query = 'SELECT department_id, department_name, department_code, limit_amount FROM departments ORDER BY department_name';
        const result = await pool.query(query);
        return result.rows;
    }  
    
    // Get department by ID
    async getDepartmentById(departmentId) {
        const query = 'SELECT department_id,limit_amount, department_name FROM departments WHERE department_id = $1';
        const result = await pool.query(query, [departmentId]);
        return result.rows[0];
    }
}

module.exports = new DepartmentModel();