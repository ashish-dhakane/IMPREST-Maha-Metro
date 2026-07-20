// src/api/authApi.js
import axiosInstance from './axiosConfig';

const authApi = {
  /**
   * Handles user login.
   * @param {string} email - User's email.
   * @param {string} password - User's password.
   * @returns {Promise<object>} - Response data including the authentication token.
   */
  login: async (email, password) => {
    try {
      // Endpoint: POST api/Auth/login
      const response = await axiosInstance.post('/Auth/login', { email, password });
      return response.data; // Includes token
    } catch (error) {
      console.error('Error during login:', error);
      throw error;
    }
  },

  /**
   * Handles user registration.
   * @param {object} userData - User registration data (e.g., name, email, password, roleId).
   * @returns {Promise<object>} - Response data from the registration.
   */
   register: async (userData, token) => {
    try {
      // Endpoint: POST api/Auth/register
      const response = await axiosInstance.post('/Auth/register', userData, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      return response.data;
    } catch (error) {
      console.error('Error during registration:', error);
      throw error;
    }
  },

  /**
   * Handles admin user registration.
   * This endpoint is typically protected and requires an existing admin token.
   * @param {object} userData - Admin user registration data.
   * @param {string} token - Authentication token of the admin user.
   * @returns {Promise<object>} - Response data from the admin registration.
   */
  registerAdmin: async (userData, token) => {
    try {
      // Endpoint: POST api/Auth/register-admin
      const response = await axiosInstance.post('/Auth/register-admin', userData, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data;
    } catch (error) {
      console.error('Error during admin registration:', error);
      throw error;
    }
  },
};

export default authApi;
