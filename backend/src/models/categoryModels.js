const pool = require('../config/database');

class CategoryModel {
    // Get all categories
    async getAllCategories() {
        const query = 'SELECT category_id, category_name FROM categories ORDER BY category_name';
        const result = await pool.query(query);
        return result.rows;
    }
}

module.exports = new CategoryModel();