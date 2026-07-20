// src/api/expenseApi.js
import axiosInstance from './axiosConfig';
const safeArray = (data) => Array.isArray(data) ? data : [];

const expenseApi = {

  /**
  * Submits multiple expenses as a batch with a single set of attachments and a common note.
  * @param {FormData} formData - FormData object containing ExpenseDataJson, BatchNote, and Files.
  * @param {string} token - Authentication token.
  * @returns {Promise<object>} - The batch submission result.
  */
  // submitBulkExpenses: async (formData,token) => {
  //   try {
  //     // New endpoint for bulk submission
  //     const userid = localStorage.getItem('user');
  //   const response =  await axiosInstance.post('/expenses/submitExpense', formData,userid);
  //       // const response = await axiosInstance.post('/expenses/submitExpense', formData, {
  //       //   headers: {
  //       //     'Content-Type': 'multipart/form-data', // Crucial for form data with files
  //       //   },
  //       // });
  //     return response.data;
  //   } catch (error) {
  //     console.error('Error submitting bulk expenses:', error);
  //     throw error;
  //   }
  // },

// expenseApi.js — submitBulkExpenses
submitBulkExpenses: async (formData, token) => {
  try {
    const authToken = token || localStorage.getItem('token');
    const response = await axiosInstance.post(
      '/expenses/submitExpense',
      formData,
      {
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      }
    );
    return response.data;
  } catch (error) {
    console.error('Error submitting bulk expenses:', error);
    throw error;
  }
},

  sendExpensesForApproval: async (payload, token) => {
    try {
      const response = await axiosInstance.post(
        '/expenses/submit-selected-expenses',
        payload,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      return response.data;
    } catch (error) {
      console.error('Error submitting selected expenses:', error);
      throw error;
    }
  },


  submitBulkExpensesDraft: async (formData, token) => {
    try {
      const authToken = token || localStorage.getItem('token');

      const response = await axiosInstance.post(
        '/expenses/submitExpenseDraft',
        formData,
        {
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
        }
      );

      return response.data;
    } catch (error) {
      console.error('Error submitting bulk expenses:', error);
      throw error;
    }
  },

  forwardBulkExpenses: async (payload, token) => {
    try {
      const authToken = token || localStorage.getItem('token');
      const response = await axiosInstance.post('/SubmitExpense/forward-bulk-expenses', payload, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      return response.data;
    } catch (error) {
      console.error("Error forwarding bulk expenses:", error);
      throw error;
    }
  },
  // ManagerApprovers
  /**
 * Fetches the list of users eligible to be approvers by department ID.
 * @param {string} token - Authentication token.
 * @param {number} departmentId - The ID of the department.
 * @returns {Promise<object[]>} - An array of user objects (e.g., {UserId: 1, UserName: 'John Doe'}).
 */
  getUsersByDepartmentIdForManager: async (token, departmentId) => {
    try {

      console.log("API CALLED");
      console.log("Department ID:", departmentId);

      const response = await axiosInstance.get(
        `/SubmitExpense/ManagerApprovers/${departmentId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          },
        }
      );

      console.log("FULL RESPONSE:", response.data);

      return safeArray(response.data.data || response.data);

    } catch (error) {

      console.error("APPROVER ERROR:", error.response?.data || error);

      return [];
    }
  },

  /**
   * Fetches the list of users eligible to be approvers by department ID.
   * @param {string} token - Authentication token.
   * @param {number} departmentId - The ID of the department.
   * @returns {Promise<object[]>} - An array of user objects (e.g., {UserId: 1, UserName: 'John Doe'}).
   */
  getUsersByDepartmentId: async (departmentId, currentUserId) => {
    try {
      const response = await axiosInstance.get(`/approvers/getUsersByDepartmentId/${departmentId}?currentUserId=${currentUserId}`);
      return safeArray(response.data.data);
    } catch (error) {
      console.error(`Error fetching approvers for department ${departmentId}:`, error);
      // Re-throw the error so the calling function can handle it (like setting approvers to [])
      throw error;
    }
  },

  getMyExpensesWithAttachments: async (token) => {
    try {
      const response = await axiosInstance.get('/expenses/users-expenses-with-attachments', {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data;
    } catch (error) {
      console.error('Error fetching user expenses with attachments:', error);
      throw error;
    }
  },
  /**
   * Saves or updates the monthly CashInHand and CashInBank balance.
   * @param {string} departmentId - The ID of the department.
   * @param {number} year - The year.
   * @param {number} month - The month (1-12).
   * @param {number} cashInHand - The cash in hand amount.
   * @param {number} cashInBank - The cash in bank amount.
   * @param {string} token - Authentication token.
   * @returns {Promise<object>} - Confirmation message.
   */
  // saveMonthlyBalance: async (departmentId, year, month, cashInHand, cashInBank, token) => {
  //   try {
  //     const response = await axiosInstance.post(`/expenses/save-balance`, {
  //       departmentId,
  //       year,
  //       month,
  //       cashInHand,
  //       cashInBank,
  //     }, {
  //       headers: { 
  //         Authorization: `Bearer ${token}`, 
  //         'Content-Type': 'application/json' 
  //       },
  //     });
  //     return response.data;
  //   } catch (error) {
  //     console.error('Error saving monthly balance:', error);
  //     throw error;
  //   }
  // },
  /**
    * Fetches the list of notifications for the current user.
    * @param {string} token - Authentication token.
    * @returns {Promise<object[]>} - An array of notification objects.
    */
  getUserNotifications: async (token) => {
    try {
      const response = await axiosInstance.get('/SubmitExpense/notifications', {
        headers: { Authorization: `Bearer ${token}` },
      });
      return safeArray(response.data.data);
    } catch (error) {
      console.error('Error fetching user notifications:', error);
      throw error;
    }
  },

  /**
   * Marks a list of notifications as read.
   * @param {number[]} notificationIds - Array of Notification IDs to mark as read.
   * @param {string} token - Authentication token.
   * @returns {Promise<object>} - Confirmation message.
   */
  markNotificationsAsRead: async (notificationIds, token) => {
    try {
      const response = await axiosInstance.post('/SubmitExpense/notifications/mark-read',
        { notificationIds: notificationIds },
        {
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        }
      );
      return response.data;
    } catch (error) {
      console.error('Error marking notifications as read:', error);
      throw error;
    }
  },


  /**
   * Fetches indents/requests for approval table.
   * @param {string} token - Authentication token.
   * @returns {Promise<object[]>} - An array of indent/request objects.
   */
  // getIndentsForApproval: async (token) => {
  //   try {
  //     // Assuming a new API endpoint for fetching indents pending approval.
  //     const response = await axiosInstance.get('/Approvals/get-pending-indents', {
  //       headers: { Authorization: `Bearer ${token}` },
  //     });
  //     return response.data;
  //   } catch (error) {
  //     console.error('Error fetching indents for approval:', error);
  //     throw error;
  //   }
  // },

  /**
     * Fetches a single expense and its attachments.
     * @param {string} id - The ExpenseId (GUID).
     * @param {string} token - Authentication token.
     * @returns {Promise<object>} - Expense details including attachments.
     */
  getExpenseWithAttachments: async (id, token) => {
    try {
      // FIX: Change endpoint to hit the ApprovalsController route, which contains the fixed logic
      const response = await axiosInstance.get(`/expenses/get-expense-with-attachments/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data;
    } catch (error) {
      console.error(`Error fetching expense with attachments for ID ${id}:`, error);
      throw error;
    }
  },
  /**
   * Fetches indents/requests for approval table, including support for pagination, sorting, and filtering.
   * @param {object} params - Object containing pagination, sorting, and filter parameters.
   * @param {string} token - Authentication token.
   * @returns {Promise<{items: object[], totalCount: number}>} - The paged data and total count.
   */
  getIndentsForApproval: async (params, token) => {
    try {
      const { page, pageSize, orderBy, order, ...filters } = params;

      const queryParams = new URLSearchParams({
        page: page + 1,
        pageSize,
        orderBy,
        order,
      });

      Object.keys(filters).forEach((key) => {
        if (filters[key]) {
          queryParams.append(key, filters[key]);
        }
      });

      const response = await axiosInstance.get(
        `/Approvals/get-pending-indents?${queryParams.toString()}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      // Backend returns { Items: [], TotalCount: N }
      return {
        items: response.data.Items,
        totalCount: response.data.TotalCount,
      };
    } catch (error) {
      console.error('Error fetching expenses for approval:', error);
      throw error;
    }
  },
  /**
   * Submits a new expense with optional file attachments.
   * @param {FormData} formData - FormData object containing expense data and files.
   * @param {string} token - Authentication token.
   * @returns {Promise<object>} - The created expense data.
   */
  submitExpenseWithFiles: async (formData, token) => {
    try {
      const response = await axiosInstance.post('/Expenses/submit-with-files-expense', formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data', // Important for file uploads
        },
      });
      return response.data;
    } catch (error) {
      console.error('Error submitting expense with files:', error);
      throw error;
    }
  },

  /**
   * Submits a new expense without file attachments.
   * @param {object} expenseData - Data for the new expense.
   * @param {string} token - Authentication token.
   * @returns {Promise<object>} - The created expense data.
   */
  submitExpense: async (expenseData, token) => {
    try {
      const response = await axiosInstance.post('/Expenses/create', expenseData, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data;
    } catch (error) {
      console.error('Error submitting expense:', error);
      throw error;
    }
  },

  // New function to check the forwarded status for a department, month, and year
  checkForwardStatus: async (departmentId, year, month, token) => {
    try {
      const response = await axiosInstance.get(
        '/Workflow/check-forward-status',
        {
          params: { departmentId, year, month },
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      return response.data;
    } catch (error) {
      console.error("Error checking forwarded status:", error);
      throw error;
    }
  },

  /**
   * Fetches an expense by its ID.
   * @param {string} id - The ID of the expense.
   * @param {string} token - Authentication token.
   * @returns {Promise<object>} - The expense data.
   */
  getExpenseById: async (id, token) => {
    try {
      const response = await axiosInstance.get(`/Expenses/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data;
    } catch (error) {
      console.error(`Error fetching expense with ID ${id}:`, error);
      throw error;
    }
  },

  // NOTE: getExpenseWithAttachments is defined earlier in this file to call
  // the ApprovalsController endpoint. That definition is the one that will be used.

  /**
   * Updates workflow status for multiple selected expenses (manager view).
   * @param {string[]} expenseIds - An array of expense IDs.
   * @param {string} token - Authentication token.
   * @returns {Promise<object>} - The response from the API.
   */
  updateWorkflowStatusBulkSelectedManager: async (expenseIds, status, token) => {
    try {
      const response = await axiosInstance.put(
        '/Workflow/update-bulk-status',
        { expenseIds, status },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }
      );
      return response.data;
    } catch (error) {
      console.error('Error updating selected expenses status:', error);
      throw error;
    }
  },
  /**
   * Deletes an expense by its ID.
   * @param {string} id - The ID of the expense to delete.
   * @param {string} token - Authentication token.
   * @returns {Promise<any>} - Response from the deletion operation.
   */
  deleteExpense: async (id, token) => {
    try {
      const response = await axiosInstance.delete(`/Expenses/delete/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data;
    } catch (error) {
      console.error(`Error deleting expense with ID ${id}:`, error);
      throw error;
    }
  },

  /**
   * Deletes a specific attachment by its ID.
   * @param {string} attachmentId - The ID of the attachment to delete.
   * @param {string} token - Authentication token.
   * @returns {Promise<any>} - Response from the deletion operation.
   */
  deleteAttachment: async (attachmentId, token) => {
    try {
      const response = await axiosInstance.delete(`/SubmitExpense/DeleteAttachment/${attachmentId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data;
    } catch (error) {
      console.error("Error deleting attachment:", error);
      throw error;
    }
  },

  /**
   * Fetches the file content of an attachment as a Blob.
   * @param {string} filePath - The file path of the attachment.
   * @param {string} token - The authentication token.
   * @returns {Promise<Blob>} - A promise that resolves to the file content as a Blob.
   */
  getAttachment: async (filePath, token) => {
    try {
      const encodedFilePath = encodeURIComponent(filePath);
      const url = `/Attachments/${encodedFilePath}`;
      const response = await axiosInstance.get(url, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob', // Important: get the response as a binary blob
      });
      return response.data;
    } catch (error) {
      console.error('Error fetching attachment:', error);
      throw error;
    }
  },

  /**
   * Updates an existing expense without files.
   * @param {string} id - The ID of the expense to update.
   * @param {object} expenseData - Data to update the expense.
   * @param {string} token - Authentication token.
   * @returns {Promise<object>} - The updated expense data.
   */
  updateExpense: async (id, expenseData, token) => {
    try {

      console.log("Fetching full details for expense ID:", id);
      console.log("Current token:", token);
      const response = await axiosInstance.put(`/SubmitExpense/update/${id}`, expenseData, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data;
    } catch (error) {
      console.error(`Error updating expense with ID ${id}:`, error);
      throw error;
    }
  },

  /**
   * Updates an existing expense with new files.
   * @param {string} id - The ID of the expense to update.
   * @param {FormData} formData - FormData object containing updated expense data and new files.
   * @param {string} token - Authentication token.
   * @returns {Promise<object>} - The updated expense data.
   */
  updateExpenseWithFiles: async (id, formData, token) => {
    try {
      const response = await axiosInstance.put(`/SubmitExpense/update-with-files/${id}`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error) {
      console.error(`Error updating expense with ID ${id}:`, error);
      throw error;
    }
  },

  /**
   * * * Updates the workflow status for multiple selected expenses.
   * @param {string[]} expenseIds - An array of expense IDs.
   * @param {number} status - The new workflow status.
   * @param {string} token - Authentication token.
   * @returns {Promise<object>} - The response from the API.
   */
  updateWorkflowStatusSelected: async (expenseIds, status, token) => {
    try {
      const response = await axiosInstance.put(
        '/Workflow/update-status-selected',
        { expenseIds, status },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }
      );
      return response.data;
    } catch (error) {
      console.error('Error updating workflow status for selected expenses:', error);
      throw error;
    }
  },

  /**
   * Updates a single expense's workflow status.
   * @param {string} expenseId - The ID of the expense to update.
   * @param {number} workflowStatus - The new workflow status.
   * @param {string} token - Authentication token.
   * @param {string} [remarks] - Optional remarks for the update.
   * @returns {Promise<object>} - The response from the API.
   */
  updateExpenseWorkflow: async (expenseId, workflowStatus, token, remarks) => {
    try {
      const response = await axiosInstance.put(
        `/Workflow/update-workflow/${expenseId}`,
        { status: workflowStatus, remarks },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }
      );
      return response.data;
    } catch (error) {
      console.error(`Error updating workflow for expense ID ${expenseId}:`, error);
      throw error;
    }
  },
  getApprovedDepartmentsForPeriod: async (token, month, year) => {
    try {
      const response = await axiosInstance.get('/Lookup/approved-departments-for-period', {
        params: { month, year },
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data;
    } catch (error) {
      console.error("Error fetching approved departments for period:", error);
      throw error;
    }
  },

  // NEW: Fetches all departments with their pending counts from the new endpoint
  getDepartmentsWithPendingCount: async (token) => {
    try {
      const response = await axiosInstance.get('/Lookup/departments-with-pending-count', {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data;
    } catch (error) {
      console.error("Error fetching departments with pending count:", error);
      throw error;
    }
  },


  /**
   * Fetches all expenses for the current user, with optional month and year filtering.
   * @param {string} token - Authentication token.
   * @param {number} [month] - Optional month (1-12) to filter expenses.
   * @param {number} [year] - Optional year to filter expenses.
   * @returns {Promise<Array<object>>} - List of expense objects.
   */
  getAllExpenses: async (token, month = null, year = null) => {
    try {
      let url = '/SubmitExpense/my-expenses';
      const params = new URLSearchParams();

      if (month !== null) {
        params.append('month', month);
      }

      if (year !== null) {
        params.append('year', year);
      }

      if (params.toString()) {
        url += `?${params.toString()}`;
      }

      const response = await axiosInstance.get(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data;
    } catch (error) {
      console.error('Error fetching all expenses:', error);
      throw error;
    }
  },
  /**
    * Fetches expenses for a specific department by month and year.
    * @param {string} token - Authentication token.
    * @param {number} month - The month to filter by.
    * @param {number} year - The year to filter by.
    * @param {string} status - Optional status filter.
    * @returns {Promise<object[]>} - An array of expense objects.
    */
  getDepartmentExpenses: async (token, month, year, status = 'All') => {
    try {
const url = `/expenses/department-expenses?month=${month}&year=${year}&status=${status}`;
      const response = await axiosInstance.get(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = response.data || [];
      return data.map(e => ({
        ...e,
        expenseId: e.expense_id,
        userId: e.user_id,
        departmentId: e.department_id,
        billNo: e.bill_no,
        approvedBy: e.approved_by,
        monthOfExpense: e.month_of_expense,
        amount: e.amount,
        expenseDate: e.expense_date,
        billDate: e.bill_date || e.expense_date,
        requestSentDate: e.created_at || e.expense_date,
        particulars: e.particulars,
        status: e.status,
        createdAt: e.created_at,
        modifiedOn: e.modified_on,
        categoryId: e.category_id,
        categoryName: e.category_name,
        workflowStatus: e.workflow_status,
        remark: e.remark,
        forwarded: e.forwarded,
        batchReferenceId: e.batch_reference_id,
        userName: e.user_name,
        email: e.email,
        departmentName: e.department_name,
        attachments: Array.isArray(e.attachments) ? e.attachments.map(att => ({
          attachmentId: att.attachment_id || att.attachmentId,
          fileName: att.file_name || att.fileName,
          filePath: att.file_path || att.filePath,
          contentType: att.content_type || att.contentType,
          fileSize: att.file_size || att.fileSize,
        })) : []
      }));
    } catch (error) {
      console.error("Error fetching department expenses:", error);
      throw error;
    }
  },
  // /**
  //  * Fetches expenses for the logged-in manager's department, with optional month, year, and status filtering.
  //  * @param {string} token - Authentication token.
  //  * @param {number} [month] - Optional month (1-12) to filter expenses.
  //  * @param {number} [year] - Optional year to filter expenses.
  //  * @param {string} [status] - Optional status to filter expenses ('Pending', 'Approved', 'Rejected', 'All').
  //  * @returns {Promise<Array<object>>} - List of expense objects.
  //  */
  // getDepartmentExpenses: async (token, month = null, year = null, status = null) => {
  //   try {
  //     let url = '/SubmitExpense/department-expenses';
  //     const params = new URLSearchParams();

  //     if (month !== null) {
  //       params.append('month', month);
  //     }
  //     if (year !== null) {
  //       params.append('year', year);
  //     }
  //     if (status !== null && status !== 'All') {
  //       params.append('status', status);
  //     }

  //     if (params.toString()) {
  //       url += `?${params.toString()}`;
  //     }

  //     const response = await axiosInstance.get(url, {
  //       headers: { Authorization: `Bearer ${token}` },
  //     });
  //     return response.data;
  //   } catch (error) {
  //     console.error('Error fetching department expenses:', error);
  //     throw error;
  //   }
  // },

  /**
   * Fetches expenses for a specific department ID, with optional month, year, and status filtering.
   * @param {string} token - Authentication token.
   * @param {number} [month] - Optional month (1-12) to filter expenses.
   * @param {number} [year] - Optional year to filter expenses.
   * @param {string} departmentId - The ID of the department.
   * @param {string} [status] - Optional status to filter expenses ('Pending', 'Approved', 'Rejected', 'All').
   * @returns {Promise<Array<object>>} - List of expense objects.
   */
  getDepartmentExpensesById: async (token, month = null, year = null, departmentId, status = null) => {
    try {
      console.log("Fetching expenses for department ID:", departmentId, "with month:", month, "year:", year, "status:", status);
      let url = `/SubmitExpense/department-expenses-id/${departmentId}`;
      const params = new URLSearchParams();

      if (month !== null) params.append("month", month);
      if (year !== null) params.append("year", year);
      if (status !== null && status !== "All") params.append("status", status);
      if (departmentId !== null) params.append("departmentId", departmentId);
      if (params.toString()) {
        url += `?${params.toString()}`;
      }

      const response = await axiosInstance.get(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = response.data || [];
      return data.map(e => ({
        ...e,
        attachments: Array.isArray(e.attachments) ? e.attachments.map(att => ({
          attachmentId: att.attachment_id || att.attachmentId,
          fileName: att.file_name || att.fileName,
          filePath: att.file_path || att.filePath,
          contentType: att.content_type || att.contentType,
          fileSize: att.file_size || att.fileSize,
        })) : []
      }));
    } catch (error) {
      console.error("Error fetching department expenses:", error);
      throw error;
    }
  },

  /**
   * Updates the status of an expense (Approved/Rejected).
   * @param {string} id - The ID of the expense to update.
   * @param {string} status - The new status ('Approved' or 'Rejected').
   * @param {string} token - Authentication token.
   * @returns {Promise<any>} - Response from the update operation.
   */
  updateExpenseStatus: async (id, status, token) => {
    try {
      const response = await axiosInstance.put(`/SubmitExpense/update-status/${id}`, { status }, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data;
    } catch (error) {
      console.error(`Error updating expense status for ID ${id}:`, error);
      throw error;
    }
  },
  rejectExpenses: async (expenseIds, token, rejectionReason) => {
    try {
      const axios = (await import('axios')).default;
      const response = await axios.post(
        'http://localhost:4000/api/expenses/reject-expenses',
        { expenseIds, rejectionReason },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      return response.data;
    } catch (error) {
      console.error('Error rejecting expenses:', error);
      throw error;
    }
  },

  approveExpenses: async (expenseIds, token) => {
    try {
      const axios = (await import('axios')).default;
      const response = await axios.post(
        'http://localhost:4000/api/expenses/approve-expenses',
        { expenseIds },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      return response.data;
    } catch (error) {
      console.error('Error approving expenses:', error);
      throw error;
    }
  },

  /**
 * Gets a specific attachment file.
 * @param {string} filePath - The path of the attachment file.
 * @param {string} token - Authentication token.
 * @returns {Promise<Blob>} - The file data as a Blob.
 */
  getAttachment: async (filePath, token) => {
    try {
      const response = await axiosInstance.get(`/Attachments/file?filePath=${encodeURIComponent(filePath)}`, {
        headers: {
          Authorization: `Bearer ${token}`
        },
        responseType: 'blob' // Important for file downloads
      });
      return response.data;
    } catch (error) {
      console.error(`Error fetching attachment from path ${filePath}:`, error);
      throw error;
    }
  },

  getAllExpensesAdmin: async (token) => {
    try {
      const response = await axiosInstance.get('/SubmitExpense/my-expenses-admin', {
        headers: { Authorization: `Bearer ${token}` },
      });
      // return response.data;
      console.log("Raw expenses data:", response.data);
      return safeArray(response.data.data);
    } catch (error) {
      console.error('Error fetching all expenses for admin:', error);
      throw error;
    }
  },

  /**
   * Updates workflow status for multiple selected expenses (manager view).
   * @param {string[]} expenseIds - An array of expense IDs.
   * @param {string} token - Authentication token.
   * @returns {Promise<object>} - The response from the API.
   */
  updateWorkflowStatusSelectedManager: async (expenseIds, status, token) => {
    try {
      console.log("Updating workflow status for expenses:", expenseIds, "to status:", status);
      const response = await axiosInstance.put(
        '/SubmitExpense/update-workflowstatus-selected-manager',
        { expenseIds, status },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }
      );
      return response.data;
    } catch (error) {
      console.error(`Error updating workflow status for expenses:`, error);
      throw error;
    }
  },

  /**
     * Fetches the monthly CashInHand and CashInBank balance for a department and period.
     * @param {string} departmentId - The ID of the department.
     * @param {number} year - The year.
     * @param {number} month - The month (1-12).
     * @param {string} token - Authentication token.
     * @returns {Promise<object>} - { cashInHand: number, cashInBank: number }
     */
  getMonthlyBalance: async (departmentId, year, month, token) => {
    try {
      const response = await axiosInstance.get(`/expenses/get-balance?departmentId=${departmentId}&year=${year}&month=${month}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      // API should return { cashInHand: 10000, cashInBank: 5000 } or { cashInHand: 0, cashInBank: 0 }
      return response.data;
    } catch (error) {
      console.error('Error fetching monthly balance:', error);
      // Return default empty object on error
      return { cashInHand: 0, cashInBank: 0 };
    }
  },

  /**
 * Downloads all attachments for a specific month/year/department as a ZIP file.
 * @param {string} departmentId - The ID of the department.
 * @param {number} year - The year.
 * @param {number} month - The month (1-12).
 * @param {string} token - Authentication token.
 * @returns {Promise<object>} - Response object containing the Blob data for the ZIP file.
 */
  downloadMonthlyAttachments: async (departmentId, year, month, token) => { // ADDED
    try {
      const response = await axiosInstance.get(
        `/Attachments/download-monthly-attachments?departmentId=${departmentId}&year=${year}&month=${month}`,
        {
          headers: { Authorization: `Bearer ${token}` },
          responseType: 'blob', // Crucial for downloading binary data (ZIP file)
        }
      );
      return response;
    } catch (error) {
      console.error('Error downloading monthly attachments:', error);
      throw error;
    }
  },

  /**
 * NEW: Downloads all attachments for a department for a specific year.
 * @param {string} departmentId - The ID of the department.
 * @param {number} year - The year.
 * @param {string} token - Authentication token.
 * @returns {Promise<Blob>} - A ZIP file blob.
 */
  downloadYearlyAttachments: async (departmentId, year, token) => {
    try {
      const response = await axiosInstance.get(`/Attachments/download-yearly-attachments?departmentId=${departmentId}&year=${year}`, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob', // Important for file downloads
      });
      return response;
    } catch (error) {
      console.error('Error downloading yearly attachments:', error);
      throw error;
    }
  },

  /**
   * NEW: Generates an expense report PDF (Monthly or Yearly).
   * @param {string} departmentId - The ID of the department.
   * @param {number} year - The year.
   * @param {number | null} month - The month (1-12) or null for a yearly report.
   * @param {string} token - Authentication token.
   * @returns {Promise<Blob>} - A PDF file blob.
   */
  generateExpenseReportPdf: async (departmentId, year, month, token) => {
    // Add month only if it's a valid number
    const monthQuery = (month !== null && !isNaN(month)) ? `&month=${month}` : '';

    try {
      const response = await axiosInstance.get(`/Attachments/generate-expense-report-pdf?departmentId=${departmentId}&year=${year}${monthQuery}`, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob', // Important for file downloads (assuming PDF is generated)
      });
      return response;
    } catch (error) {
      console.error('Error generating expense report PDF:', error);
      throw error;
    }
  },

  /**
 * Fetches the monthly expense summary (e.g., pending count) for the current user's department for a given year.
 * @param {string} departmentId - The ID of the department.
 * @param {number} year - The year.
 * @param {string} token - Authentication token.
 * @returns {Promise<object[]>} - Array of monthly summary objects {month: number, totalExpenses: number, pendingCount: number, approvedAmount: number}.
 */
  getMonthlySummaryForManager: async (departmentId, year, token) => {
    try {
      const response = await axiosInstance.get(
        '/Expenses/monthly-summary-for-manager', // New endpoint
        {
          params: { departmentId, year },
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      // Backend should return an array of 12 objects, one for each month, with relevant stats
      return safeArray(response.data.data);
    } catch (error) {
      console.error("Error fetching monthly summary for manager:", error);
      // Return a default structure on error for all 12 months
      return Array.from({ length: 12 }, (_, i) => ({ month: i + 1, totalExpenses: 0, pendingCount: 0, approvedAmount: 0 }));
    }
  },
  getExpensesForwardedToMe: async (token) => {
    try {
      const response = await axiosInstance.get(
        '/expenses/forwarded-to-me',
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      // Backend returns { success: true, data: [...] } with snake_case fields
      // Map to camelCase so the table's expenseId, billNo, etc. work correctly
      const raw = safeArray(response.data?.data ?? response.data);
      return raw.map(e => ({
        expenseId: e.expense_id,
        userId: e.user_id,
        departmentId: e.department_id,
        billNo: e.bill_no,
        approvedBy: e.approved_by,
        monthOfExpense: e.month_of_expense,
        amount: e.amount,
        expenseDate: e.expense_date,
        billDate: e.bill_date || e.expense_date,
        requestSentDate: e.created_at || e.expense_date,
        particulars: e.particulars,
        status: e.status,
        createdAt: e.created_at,
        modifiedOn: e.modified_on,
        categoryId: e.category_id,
        categoryName: e.category_name,
        workflowStatus: e.workflow_status,
        remark: e.remark,
        forwarded: e.forwarded,
        batchReferenceId: e.batch_reference_id,
        userName: e.user_name,
        email: e.email,
        departmentName: e.department_name,
        attachments: Array.isArray(e.attachments) ? e.attachments.map(att => ({
          attachmentId: att.attachment_id || att.attachmentId,
          fileName: att.file_name || att.fileName,
          filePath: att.file_path || att.filePath,
          contentType: att.content_type || att.contentType,
          fileSize: att.file_size || att.fileSize,
        })) : [],
      }));
    } catch (error) {
      console.error("Error fetching forwarded expenses:", error);
      return [];
    }
  },

  /**
   * Saves or updates the monthly CashInHand and CashInBank balance.
   * @param {string} departmentId - The ID of the department.
   * @param {number} year - The year.
   * @param {number} month - The month (1-12).
   * @param {number} cashInHand - The cash in hand amount.
   * @param {number} cashInBank - The cash in bank amount.
   * @param {string} token - Authentication token.
   * @returns {Promise<object>} - Confirmation message.
   */
  saveMonthlyBalance: async (departmentId, year, month, cashInHand, cashInBank, token) => {
    try {
      const response = await axiosInstance.post(`/expenses/save-balance`, {
        departmentId,
        year,
        month,
        cashInHand,
        cashInBank,
      }, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data;
    } catch (error) {
      console.error('Error saving monthly balance:', error);
      throw error;
    }
  },

  // ============================================
  // FINANCE: Approve individual expense
  // ============================================
  financeApproveExpense: async (expenseId, remarks, token) => {
    try {
      const response = await axiosInstance.post(
        `/expenses/finance/approve/${expenseId}`,
        { remarks },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      return response.data;
    } catch (error) {
      console.error('Error approving expense (Finance):', error);
      throw error;
    }
  },

  // ============================================
  // FINANCE: Reject individual expense
  // ============================================
  financeRejectExpense: async (expenseId, rejectionReason, token) => {
    try {
      const response = await axiosInstance.post(
        `/expenses/finance/reject/${expenseId}`,
        { rejectionReason },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      return response.data;
    } catch (error) {
      console.error('Error rejecting expense (Finance):', error);
      throw error;
    }
  },

  // ============================================
  // FINANCE: Approve entire batch
  // ============================================
  financeApproveBatch: async (batchReferenceId, remarks, token) => {
    try {
      const response = await axiosInstance.post(
        `/expenses/finance/approve-batch`,
        { batchReferenceId, remarks },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      return response.data;
    } catch (error) {
      console.error('Error approving batch (Finance):', error);
      throw error;
    }
  },

  // ============================================
  // FINANCE: Get expenses grouped by batch
  // ============================================
  getExpensesGroupedByBatch: async (token, departmentId, month, year, workflowStatus = null) => {
    try {
      const params = {};
      if (departmentId) params.departmentId = departmentId;
      if (month) params.month = month;
      if (year) params.year = year;
      if (workflowStatus) params.workflowStatus = workflowStatus;

      const response = await axiosInstance.get('/expenses/finance/grouped', {
        params,
        headers: { Authorization: `Bearer ${token}` }
      });
      return safeArray(response.data?.data ?? response.data);
    } catch (error) {
      console.error('Error fetching grouped expenses:', error);
      return [];
    }
  },

  // ============================================
  // FINANCE: Get departments with pending count
  // ============================================
  getDepartmentsWithPendingCount: async (token, workflowStatus, month, year) => {
    try {
      const params = {};
      if (workflowStatus !== undefined) params.workflowStatus = workflowStatus;
      if (month) params.month = month;
      if (year) params.year = year;

      const response = await axiosInstance.get('/expenses/finance/departments-pending', {
        params,
        headers: { Authorization: `Bearer ${token}` }
      });
      return safeArray(response.data?.data ?? response.data);
    } catch (error) {
      console.error('Error fetching departments pending count:', error);
      return [];
    }
  },

  resubmitExpense: async (expenseId, remarks, token) => {
    try {
      const response = await axiosInstance.post(
        `/Workflow/resubmit/${expenseId}`,
        { remarks },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      return response.data;
    } catch (error) {
      console.error('Error resubmitting expense:', error);
      throw error;
    }
  },
  
  checkMySubmission: async (token) => {
    try {
      const response = await axiosInstance.get('/expenses/check-my-submission', {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data || { alreadySubmitted: false, hasDraft: false, draftBatchId: null };
    } catch (e) {
      return { alreadySubmitted: false, hasDraft: false, draftBatchId: null };
    }
  },
  
  getForwardList: async (token) => {
    try {
      const response = await axiosInstance.get('/approvers/forward-list', {
        headers: { Authorization: `Bearer ${token}` },
      });
      return safeArray(response.data?.data ?? response.data);
    } catch (error) {
      console.error('Error fetching forward list:', error);
      return [];
    }
  },
  getFinanceAnalytics: async (token, params = {}) => {
    try {
      const response = await axiosInstance.get('/expenses/finance/analytics', {
        params,
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data?.data ?? null;
    } catch (error) {
      console.error('Error fetching finance analytics:', error);
      return null;
    }
  },
};

export default expenseApi;