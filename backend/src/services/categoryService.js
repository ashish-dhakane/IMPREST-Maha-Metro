const categoryModels = require('../models/categoryModels');

class CategoryService {   

    async getCategories() {
     try {      
         return await categoryModels.getAllCategories(); 
        } catch (error) {   
         throw new Error(`Failed to fetch categories: ${error.message}`);
        }
        }
}

module.exports = new CategoryService();