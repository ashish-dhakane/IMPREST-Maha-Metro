// src/api/roleApi.js
import axiosInstance from './axiosConfig';

const roleApi = {
  getAllRoles: async (token) => {
    try {
      const response = await axiosInstance.get('/roles/getRoles', {
        headers: { Authorization: `Bearer ${token}` },
      });
      // handle both plain array and { data: [] } wrapped response
      return Array.isArray(response.data) ? response.data : response.data?.data || [];
    } catch (error) {
      console.error('Error fetching roles:', error);
      throw error;
    }
  },

  createRole: async (roleData, token) => {
    try {
      const response = await axiosInstance.post('/roles', roleData, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data;
    } catch (error) {
      console.error('Error creating role:', error);
      throw error;
    }
  },

  updateRole: async (id, roleData, token) => {
    try {
      const response = await axiosInstance.put(`/roles/${id}`, roleData, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data;
    } catch (error) {
      console.error(`Error updating role ${id}:`, error);
      throw error;
    }
  },

  deleteRole: async (id, token) => {
    try {
      const response = await axiosInstance.delete(`/roles/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data;
    } catch (error) {
      console.error(`Error deleting role ${id}:`, error);
      throw error;
    }
  },
};

export default roleApi;