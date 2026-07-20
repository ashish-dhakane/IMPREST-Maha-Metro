const deepartmentModel = require('../models/departmentModel');

class DepartmentService {   

   async getAllDepartments() {
    try {      
        return await deepartmentModel.getAllDepartments();
    } catch (error) {
      throw new Error(`Failed to fetch departments: ${error.message}`);
    }
    }

    async getDepartmentById(departmentId) {
      try {
        const department = await deepartmentModel.getDepartmentById(departmentId);
        if (!department) {
          throw new Error('Department not found');
        }
        return department;
      } catch (error) {
        throw new Error(`Failed to fetch department: ${error.message}`);
      }     
}


}
module.exports = new DepartmentService();