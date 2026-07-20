import axiosInstance from './axiosConfig';

const departmentManagerApi = {
  /**
   * Assign a manager to a department
   */
  assignManagerToDepartment: async (departmentId, managerId, token) => {
    try {
      const response = await axiosInstance.post(
        '/department-managers/assign',
        { departmentId, managerId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      return response.data;
    } catch (error) {
      console.error('Error assigning manager:', error);
      throw error;
    }
  },

  /**
   * Remove manager from a department
   */
  removeManagerFromDepartment: async (departmentId, token) => {
    try {
      const response = await axiosInstance.delete(
        `/department-managers/${departmentId}/manager`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      return response.data;
    } catch (error) {
      console.error('Error removing manager:', error);
      throw error;
    }
  },

  /**
   * Get department with its manager
   */
  getDepartmentWithManager: async (departmentId, token) => {
    try {
      const response = await axiosInstance.get(
        `/department-managers/${departmentId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      return response.data;
    } catch (error) {
      console.error('Error fetching department:', error);
      throw error;
    }
  },

  /**
   * Get all departments with their managers
   */
  getAllDepartmentsWithManagers: async (token) => {
    try {
      const response = await axiosInstance.get(
        '/department-managers',
        { headers: { Authorization: `Bearer ${token}` } }
      );
      return response.data;
    } catch (error) {
      console.error('Error fetching departments:', error);
      throw error;
    }
  },

  /**
   * Get available managers (not assigned to any department)
   */
  getAvailableManagers: async (token) => {
    try {
      const response = await axiosInstance.get(
        '/department-managers/available/list',
        { headers: { Authorization: `Bearer ${token}` } }
      );
      return response.data;
    } catch (error) {
      console.error('Error fetching available managers:', error);
      throw error;
    }
  },

  /**
   * Get manager for a specific department
   */
  getManagerForDepartment: async (departmentId, token) => {
    try {
      const response = await axiosInstance.get(
        `/department-managers/${departmentId}/manager`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      return response.data;
    } catch (error) {
      console.error('Error fetching manager:', error);
      throw error;
    }
  }
};

export default departmentManagerApi;
