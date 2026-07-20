const pool = require('../config/database');

class DepartmentManagerService {
  /**
   * Assign a manager to a department
   * @param {number} departmentId - Department ID
   * @param {number} managerId - User ID of the manager (must have role_id = 2)
   * @returns {Object} - Updated department with manager
   */
  async assignManagerToDepartment(departmentId, managerId) {
    try {
      // 1. Validate manager exists and has manager role (role_id = 2)
      const managerCheck = await pool.query(
        'SELECT user_id, role_id, user_name FROM users WHERE user_id = $1',
        [managerId]
      );

      if (managerCheck.rows.length === 0) {
        throw new Error('Manager user not found');
      }

      const manager = managerCheck.rows[0];
      if (manager.role_id !== 2) {
        throw new Error('Selected user is not a manager (role_id must be 2)');
      }

      // 2. Validate department exists
      const deptCheck = await pool.query(
        'SELECT department_id, department_name FROM departments WHERE department_id = $1',
        [departmentId]
      );

      if (deptCheck.rows.length === 0) {
        throw new Error('Department not found');
      }

      // 3. Check if manager is already assigned to another department
      const existingAssignment = await pool.query(
        'SELECT department_id, department_name FROM departments WHERE manager_id = $1 AND department_id != $2',
        [managerId, departmentId]
      );

      if (existingAssignment.rows.length > 0) {
        throw new Error(
          `Manager is already assigned to department: ${existingAssignment.rows[0].department_name}`
        );
      }

      // 4. Update department with new manager
const result = await pool.query(
        `UPDATE departments 
         SET manager_id = $1
         WHERE department_id = $2 
         RETURNING department_id, department_name, manager_id, department_code, limit_amount`,
        [managerId, departmentId]
      );

      return {
        success: true,
        message: `Manager "${manager.user_name}" assigned to department "${deptCheck.rows[0].department_name}"`,
        data: result.rows[0]
      };
    } catch (error) {
      throw new Error(`Failed to assign manager: ${error.message}`);
    }
  }

  /**
   * Remove manager from a department
   * @param {number} departmentId - Department ID
   * @returns {Object} - Updated department
   */
  async removeManagerFromDepartment(departmentId) {
    try {
      const result = await pool.query(
       `UPDATE departments 
 SET manager_id = NULL
 WHERE department_id = $1 
 RETURNING department_id, department_name, manager_id, department_code, limit_amount`,
        [departmentId]
      );

      if (result.rows.length === 0) {
        throw new Error('Department not found');
      }

      return {
        success: true,
        message: 'Manager removed from department',
        data: result.rows[0]
      };
    } catch (error) {
      throw new Error(`Failed to remove manager: ${error.message}`);
    }
  }

  /**
   * Get department with its assigned manager details
   * @param {number} departmentId - Department ID
   * @returns {Object} - Department with manager info
   */
  async getDepartmentWithManager(departmentId) {
    try {
      const result = await pool.query(
        `SELECT 
           d.department_id,
           d.department_code,
           d.department_name,
           d.description,
           d.limit_amount,
           d.manager_id,
           u.user_id,
           u.user_name,
           u.email,
           r.role_name
         FROM departments d
         LEFT JOIN users u ON d.manager_id = u.user_id
         LEFT JOIN roles r ON u.role_id = r.role_id
         WHERE d.department_id = $1`,
        [departmentId]
      );

      if (result.rows.length === 0) {
        throw new Error('Department not found');
      }

      return result.rows[0];
    } catch (error) {
      throw new Error(`Failed to fetch department: ${error.message}`);
    }
  }

  /**
   * Get all departments with their managers
   * @returns {Array} - List of departments with manager info
   */
  async getAllDepartmentsWithManagers() {
    try {
      const result = await pool.query(
        `SELECT 
           d.department_id,
           d.department_code,
           d.department_name,
           d.description,
           d.limit_amount,
           d.manager_id,
           u.user_id,
           u.user_name,
           u.email,
           r.role_name
         FROM departments d
         LEFT JOIN users u ON d.manager_id = u.user_id
         LEFT JOIN roles r ON u.role_id = r.role_id
         ORDER BY d.department_name`
      );

      return result.rows;
    } catch (error) {
      throw new Error(`Failed to fetch departments: ${error.message}`);
    }
  }

  /**
   * Get list of available managers (not assigned to any department)
   * @returns {Array} - List of users with manager role
   */
  async getAvailableManagers() {
    try {
      const result = await pool.query(
        `SELECT 
           u.user_id,
           u.user_name,
           u.email,
           u.department_id,
           d.department_name,
           (SELECT department_name FROM departments WHERE manager_id = u.user_id) AS managed_department
         FROM users u
         LEFT JOIN departments d ON u.department_id = d.department_id
         WHERE u.role_id = 2 AND u.is_active = true
         ORDER BY u.user_name`
      );

      return result.rows;
    } catch (error) {
      throw new Error(`Failed to fetch available managers: ${error.message}`);
    }
  }

  /**
   * Get manager for a specific department
   * @param {number} departmentId - Department ID
   * @returns {Object} - Manager details or null
   */
  async getManagerForDepartment(departmentId) {
    try {
      const result = await pool.query(
        `SELECT 
           u.user_id,
           u.user_name,
           u.email,
           u.department_id,
           r.role_name
         FROM departments d
         LEFT JOIN users u ON d.manager_id = u.user_id
         LEFT JOIN roles r ON u.role_id = r.role_id
         WHERE d.department_id = $1`,
        [departmentId]
      );

      return result.rows.length > 0 ? result.rows[0] : null;
    } catch (error) {
      throw new Error(`Failed to fetch manager: ${error.message}`);
    }
  }
}

module.exports = new DepartmentManagerService();
