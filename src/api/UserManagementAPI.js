// src/api/userApi.js
import axiosInstance from './axiosConfig';

const userApi = {
  /**
   * Fetches all users.
   * @param {string} token - Authentication token.
   * @returns {Promise<Array<object>>} - List of user objects.
   */
  getAllUsers: async (token) => {
    try {
      const response = await axiosInstance.get('/Users', {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data;
    } catch (error) {
      console.error('Error fetching users:', error);
      throw error;
    }
  },

  /**
   * Updates a user's details.
   * @param {string} userId - The ID of the user to update.
   * @param {object} userData - The new user data.
   * @param {string} token - Authentication token.
   * @returns {Promise<any>} - Response from the update operation.
   */
  updateUser: async (userId, userData, token) => {
    try {
      // The API call expects the entire user object to be updated.
      // The backend controller will handle assigning the correct fields.
      const response = await axiosInstance.put(`/Users/update`, { ...userData, UserId: userId }, {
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
