// src/api/departmentApi.js
import axiosInstance from './axiosConfig';

const departmentApi = {

  getAllDepartments: async (token) => {
    try {
      const response = await axiosInstance.get('/departments/getAllDepartments');
      
      // DEBUG: remove this after fixing
      console.log('RAW dept[0]:', JSON.stringify(response.data?.data?.[0] || response.data?.[0]));
      
      const data = response.data?.data || response.data;
      const arr = Array.isArray(data) ? data : [];
      return arr.map(d => ({
        departmentId:   d.departmentId   ?? d.department_id,
        departmentName: d.departmentName ?? d.department_name,
        departmentCode: d.departmentCode ?? d.department_code,
        description:    d.description,
        limit:          d.limit ?? d.limit_amount ?? d.budget_limit ?? d.budget ?? 0,
      }));
    } catch (error) {
      console.error('Error fetching departments:', error);
      throw error;
    }
  },

  getDepartmentById: async (departmentId, token) => {
    try {
      const response = await axiosInstance.get(`/departments/getDepartmentById/${departmentId}`);
      return response.data;
    } catch (error) {
      console.error(`Error fetching department with ID ${departmentId}:`, error);
      throw error;
    }
  },

  getApprovedDepartmentsForPeriod: async (token, startDate, endDate) => {
    try {
      const response = await axiosInstance.get('/Lookup/approved-departments-for-period', {
        headers: { Authorization: `Bearer ${token}` },
        params: { startDate, endDate }
      });
      return response.data;
    } catch (error) {
      console.error('Error fetching approved departments for period:', error);
      throw error;
    }
  },

  updateDepartmentLimit: async (departmentId, limit, token) => {
    try {
      const response = await axiosInstance.put(`/departments/update-limit/${departmentId}`, { limit }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      return response.data;
    } catch (error) {
      console.error(`Error updating department limit ${departmentId}:`, error);
      throw error;
    }
  },

  createDepartment: async (departmentData, token) => {
    try {
      const response = await axiosInstance.post('/departments/createDepartment', departmentData, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data;
    } catch (error) {
      console.error('Error creating department:', error);
      throw error;
    }
  },

  updateDepartment: async (id, departmentData, token) => {
    try {
      const response = await axiosInstance.put(`/departments/${id}`, departmentData, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data;
    } catch (error) {
      console.error(`Error updating department ${id}:`, error);
      throw error;
    }
  },

  deleteDepartment: async (id, token) => {
    try {
      const response = await axiosInstance.delete(`/departments/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data;
    } catch (error) {
      console.error(`Error deleting department ${id}:`, error);
      throw error;
    }
  },

};

export default departmentApi;