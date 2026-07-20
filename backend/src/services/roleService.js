const roleModel = require('../models/roleModel');

class RoleService {   

   async getAllRoles() {
    try {      
        return await roleModel.getAllRoles();
    } catch (error) {
      throw new Error(`Failed to fetch roles: ${error.message}`);
    }
    }

}

module.exports = new RoleService();