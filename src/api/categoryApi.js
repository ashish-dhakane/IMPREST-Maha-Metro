// // src/api/categoryApi.js
import axiosInstance from './axiosConfig';

const categoryApi = {
  /**
   * Fetches all categories.
   * @param {string} token - Authentication token.
   * @returns {Promise<Array<object>>} - List of category objects.
   */
  // getAllCategories: async (token) => {
  //   try {
  //     // Endpoint: GET api/Lookup/categories
  //     const response = await axiosInstance.get('/Lookup/categories', {
  //       headers: { Authorization: `Bearer ${token}` },
  //     });
  //     return response.data;
  //   } catch (error) {
  //     console.error('Error fetching categories:', error);
  //     throw error;
  //   }
  // },
// };

// export default categoryApi;

// src/api/categoryApi.js
// import axiosInstance from './axiosConfig';

// NOTE: Update and delete endpoints are assumed. Create and Get endpoints are confirmed.

// const categoryApi = {
  /**
   * Fetches all categories.
   * @param {string} token - Authentication token.
   * @returns {Promise<Array<object>>} - List of category objects.
   */
  getAllCategories: async () => {
    try {
      // Endpoint: GET api /categories
      const response = await axiosInstance.get('/categories/getCategory');
      return response.data;
    } catch (error) {
      console.error('Error fetching categories:', error);
      throw error;
    }
  },

  /**
   * Creates a new category.
   * @param {object} categoryData - The data for the new category.
   * @param {string} token - Authentication token.
   */
  createCategory: async (categoryData, token) => {
    try {
      // This endpoint is confirmed by StaticDataAndLookupsController.cs
      return await axiosInstance.post('/Lookup/categories', categoryData, {
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch (error) {
      console.error('Error creating category:', error);
      throw error;
    }
  },

  /**
   * Updates an existing category.
   * @param {string} id - The ID of the category to update.
   * @param {object} categoryData - The updated data.
   * @param {string} token - Authentication token.
   */
  updateCategory: async (id, categoryData, token) => {
    try {
      return await axiosInstance.put(`/Lookup/categories/${id}`, categoryData, {
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch (error) {
      console.error(`Error updating category ${id}:`, error);
      throw error;
    }
  },

  /**
   * Deletes a category.
   * @param {string} id - The ID of the category to delete.
   * @param {string} token - Authentication token.
   */
  deleteCategory: async (id, token) => {
    try {
      return await axiosInstance.delete(`/Lookup/categories/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch (error) {
      console.error(`Error deleting category ${id}:`, error);
      throw error;
    }
  },
};

export default categoryApi;