// src/api/userApi.js
import axiosInstance from './axiosConfig';

const userApi = {
  getAllUsers: async (token) => {
    try {
      const response = await axiosInstance.get('/users', {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data;
    } catch (error) {
      console.error('Error fetching users:', error);
      throw error;
    }
  },

  updateUser: async (userId, userData, token) => {
    try {
      const response = await axiosInstance.put(`/users/update`, { ...userData, UserId: userId }, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data;
    } catch (error) {
      console.error(`Error updating user ${userId}:`, error);
      throw error;
    }
  },
};

export default userApi;