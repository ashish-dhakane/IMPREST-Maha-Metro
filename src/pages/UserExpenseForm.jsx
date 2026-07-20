import React, { useState, useEffect } from 'react';
import {
  Typography, TextField, Button, Box, Paper, MenuItem, Select, FormControl, InputLabel,
  Grid, IconButton, Chip, Alert, CircularProgress
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import { useAuth } from '../contexts/AuthContext';
import expenseApi from '../api/expenseApi';
import departmentApi from '../api/departmentApi';
import categoryApi from '../api/categoryApi';

export default function UserExpenseForm({ expenseToEdit, onSubmitSuccess, onClose }) {
  const { token } = useAuth();
  const [categories, setCategories] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [formErrors, setFormErrors] = useState({});

  // State for new and existing attachments
  const [newAttachments, setNewAttachments] = useState([]);
  const [existingAttachments, setExistingAttachments] = useState([]);

  const [expense, setExpense] = useState({
    particulars: '',
    amount: '',
    billNo: '',
    billDate: '',
    categoryId: '',
    departmentId: '',
  });

  useEffect(() => {
    // Populate form if we are in edit mode
    if (expenseToEdit) {
      setExpense({
        particulars: expenseToEdit.particulars,
        amount: expenseToEdit.amount,
        billNo: expenseToEdit.billNo,
        billDate: expenseToEdit.billDate.split('T')[0], // Format date for input
        categoryId: expenseToEdit.categoryId,
        departmentId: expenseToEdit.departmentId,
      });
      // Set existing attachments from the expenseToEdit object
      setExistingAttachments(expenseToEdit.attachments || []);
    }
  }, [expenseToEdit]);

  useEffect(() => {
    const fetchData = async () => {
      if (token) {
        try {
          const fetchedCategories = await categoryApi.getCategories(token);
          setCategories(fetchedCategories);
          const fetchedDepartments = await departmentApi.getDepartments(token);
          setDepartments(fetchedDepartments);
        } catch (err) {
          console.error('Error fetching categories or departments:', err);
        }
      }
    };
    fetchData();
  }, [token]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setExpense({ ...expense, [name]: value });
  };

  const handleFileChange = (e) => {
    // Add new files to the newAttachments state
    setNewAttachments([...newAttachments, ...e.target.files]);
  };

  const handleRemoveExistingFile = (attachmentId) => {
    // Filter out the attachment to be removed from the existingAttachments state
    setExistingAttachments(existingAttachments.filter(att => att.id !== attachmentId));
  };

  const handleRemoveNewFile = (fileToRemove) => {
    // Filter out the file to be removed from the newAttachments state
    setNewAttachments(newAttachments.filter(file => file !== fileToRemove));
  };

  const validateForm = () => {
    const errors = {};
    if (!expense.particulars) errors.particulars = 'Particulars are required.';
    if (!expense.amount || isNaN(expense.amount)) errors.amount = 'A valid amount is required.';
    if (!expense.billNo) errors.billNo = 'Bill No. is required.';
    if (!expense.billDate) errors.billDate = 'Bill Date is required.';
    if (!expense.categoryId) errors.categoryId = 'Category is required.';
    if (!expense.departmentId) errors.departmentId = 'Department is required.';

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setLoading(true);
    setError(null);

    const formData = new FormData();
    formData.append('particulars', expense.particulars);
    formData.append('amount', expense.amount);
    formData.append('billNo', expense.billNo);
    formData.append('billDate', expense.billDate);
    formData.append('categoryId', expense.categoryId);
    formData.append('departmentId', expense.departmentId);

    // Append new files to the FormData object
    newAttachments.forEach(file => {
      formData.append('files', file);
    });

    try {
      if (expenseToEdit) {
        // Handle edit submission
        // You'll need an endpoint that handles updates and file management
        // The endpoint should take a list of attachment IDs to delete.
        // For this example, we'll send the entire list of remaining attachments.
        const attachmentIdsToDelete = expenseToEdit.attachments
          .filter(att => !existingAttachments.some(eAtt => eAtt.id === att.id))
          .map(att => att.id);

        await expenseApi.updateExpense(
          expenseToEdit.id,
          { ...expense, attachmentIdsToDelete },
          newAttachments,
          token
        );
        onSubmitSuccess();
        if (onClose) onClose();
      } else {
        // Handle new expense submission
        await expenseApi.submitExpenseWithFiles(formData, token);
        onSubmitSuccess();
      }
    } catch (err) {
      setError('Failed to submit expense. Please try again.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ p: 3, display: 'flex', justifyContent: 'center' }}>
      <Paper sx={{ p: 4, maxWidth: 600, width: '100%' }}>
        <Typography variant="h5" component="h2" gutterBottom>
          {expenseToEdit ? 'Edit Expense' : 'Add New Expense'}
        </Typography>
        {error && <Alert severity="error">{error}</Alert>}
        <Box component="form" onSubmit={handleSubmit} noValidate sx={{ mt: 2 }}>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Particulars"
                name="particulars"
                value={expense.particulars}
                onChange={handleChange}
                error={!!formErrors.particulars}
                helperText={formErrors.particulars}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Amount"
                name="amount"
                type="number"
                value={expense.amount}
                onChange={handleChange}
                error={!!formErrors.amount}
                helperText={formErrors.amount}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Bill No."
                name="billNo"
                value={expense.billNo}
                onChange={handleChange}
                error={!!formErrors.billNo}
                helperText={formErrors.billNo}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Bill Date"
                name="billDate"
                type="date"
                InputLabelProps={{ shrink: true }}
                value={expense.billDate}
                onChange={handleChange}
                error={!!formErrors.billDate}
                helperText={formErrors.billDate}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth error={!!formErrors.categoryId}>
                <InputLabel>Category</InputLabel>
                <Select
                  label="Category"
                  name="categoryId"
                  value={expense.categoryId}
                  onChange={handleChange}
                >
                  {categories.map((cat) => (
                    <MenuItem key={cat.id} value={cat.id}>
                      {cat.name}
                    </MenuItem>
                  ))}
                </Select>
                {formErrors.categoryId && <Typography color="error">{formErrors.categoryId}</Typography>}
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6}>
              <FormControl fullWidth error={!!formErrors.departmentId}>
                <InputLabel>Department</InputLabel>
                <Select
                  label="Department"
                  name="departmentId"
                  value={expense.departmentId}
                  onChange={handleChange}
                >
                  {departments.map((dept) => (
                    <MenuItem key={dept.id} value={dept.id}>
                      {dept.name}
                    </MenuItem>
                  ))}
                </Select>
                {formErrors.departmentId && <Typography color="error">{formErrors.departmentId}</Typography>}
              </FormControl>
            </Grid>
            <Grid item xs={12}>
              <Typography variant="subtitle1" sx={{ mt: 2, mb: 1 }}>
                Attachments
              </Typography>
              {/* Display existing attachments */}
              {existingAttachments.length > 0 && (
                <Box sx={{ mb: 2 }}>
                  <Typography variant="body2" color="text.secondary">Existing Files:</Typography>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1 }}>
                    {existingAttachments.map((attachment) => (
                      <Chip
                        key={attachment.id}
                        label={attachment.fileName}
                        onDelete={() => handleRemoveExistingFile(attachment.id)}
                        deleteIcon={<DeleteIcon />}
                        variant="outlined"
                        sx={{ bgcolor: 'grey.100' }}
                      />
                    ))}
                  </Box>
                </Box>
              )}

              {/* Display new attachments */}
              {newAttachments.length > 0 && (
                <Box sx={{ mb: 2 }}>
                  <Typography variant="body2" color="text.secondary">New Files to Upload:</Typography>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1 }}>
                    {newAttachments.map((file, index) => (
                      <Chip
                        key={index}
                        label={file.name}
                        onDelete={() => handleRemoveNewFile(file)}
                        deleteIcon={<DeleteIcon />}
                        color="primary"
                        variant="outlined"
                      />
                    ))}
                  </Box>
                </Box>
              )}

              {/* File input for adding new attachments */}
              <Box>
                <input
                  accept="image/*,application/pdf"
                  style={{ display: 'none' }}
                  id="file-upload"
                  multiple
                  type="file"
                  onChange={handleFileChange}
                />
                <label htmlFor="file-upload">
                  <Button
                    variant="outlined"
                    component="span"
                    startIcon={<AttachFileIcon />}
                  >
                    Add Attachments
                  </Button>
                </label>
              </Box>
            </Grid>
          </Grid>

          <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 3 }}>
            <Button onClick={onClose} sx={{ mr: 1 }}>Cancel</Button> 
            <Button
              type="submit"
              variant="contained"
              disabled={loading || !validateForm}
              endIcon={loading && <CircularProgress size={20} />}
            >
              {expenseToEdit ? 'Save Changes' : 'Submit Expense'}
            </Button>
          </Box>
        </Box>
      </Paper>
    </Box>
  );
}
