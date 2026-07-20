import React, { useState, useEffect, useRef } from 'react';
import {
  TextField, Button, Box, IconButton,
  FormControl, InputLabel, MenuItem, Select, Typography,
  Alert, Snackbar, Chip,
  Dialog, DialogTitle, DialogContent, DialogActions,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import DeleteIcon from '@mui/icons-material/Delete';
import { useAuth } from '../contexts/AuthContext';
import expenseApi from '../api/expenseApi';
import categoryApi from '../api/categoryApi';
import { LocalizationProvider, DatePicker } from '@mui/x-date-pickers';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { enIN } from 'date-fns/locale';

export default function ExpenseForm({
  onClose,
  onSubmitSuccess,
  expenseToEdit,
  balance = 0,
  selectedMonth, 
  selectedYear,
  deptLimit = 0,
}) {
  const { token, user } = useAuth();
  const departmentId =
    user?.departmentId ||
    (localStorage.getItem('user')
      ? JSON.parse(localStorage.getItem('user')).departmentId
      : null) ||
    null;

  const [particulars, setParticulars] = useState('');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [billNo, setBillNo] = useState('');
  const [billDate, setBillDate] = useState(null);
  const [categoryId, setCategoryId] = useState('');
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [existingAttachments, setExistingAttachments] = useState([]);
  const [categories, setCategories] = useState([]);
  const [errors, setErrors] = useState({});
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');
  const [snackbarSeverity, setSnackbarSeverity] = useState('success');

  // State for attachment deletion confirmation
  const [deleteAttachConfirmOpen, setDeleteAttachConfirmOpen] = useState(false);
  const [attachmentToDelete, setAttachmentToDelete] = useState(null);

  const fileInputRef = useRef(null);

  useEffect(() => {
    if (expenseToEdit) {
      setParticulars(expenseToEdit.particulars || '');
      setDescription(expenseToEdit.description || '');
      setAmount(
        expenseToEdit.amount ? parseFloat(expenseToEdit.amount).toFixed(2) : ''
      );
      setBillNo(expenseToEdit.billNo || '');
      setBillDate(
        expenseToEdit.expenseDate ? new Date(expenseToEdit.expenseDate) : null
      );
      setCategoryId(expenseToEdit.categoryId || '');
      // THIS IS THE CORRECTED LINE
      setExistingAttachments(expenseToEdit.attachments || []);
      setSelectedFiles([]);
    } else {
      setParticulars('');
      setDescription('');
      setAmount('');
      setBillNo('');
      setBillDate(null);
      setCategoryId('');
      setSelectedFiles([]);
      setExistingAttachments([]);
    }
    setErrors({});
  }, [expenseToEdit, selectedMonth, selectedYear]);

  useEffect(() => {
    const fetchCategories = async () => {
      if (!token) return;
      try {
        const data = await categoryApi.getAllCategories(token);
        setCategories(data);
      } catch (error) {
        console.error('Error fetching categories:', error);
        setSnackbarMessage('Failed to load categories.');
        setSnackbarSeverity('error');
        setSnackbarOpen(true);
      }
    };
    fetchCategories();
  }, [token]);

  // Function to remove the GUID and underscore prefix from the file name
const cleanFileName = (fileName) => {
  const parts = fileName.split('_');
  if (parts.length > 1) {
    // Rejoin the parts after the first one (which is the GUID)
    return parts.slice(1).join('_');
  }
  // If no underscore, return the original name
  return fileName;
};

  // Normalize numeric props
  const bal = Number(balance || 0);
  const limit = Number(deptLimit || 0);

  // Helper: compute balanceToCheck (use plain balance for new expense; add back original amount when editing)
  const computeBalanceToCheck = () => {
    if (expenseToEdit) {
      const original = parseFloat(expenseToEdit.amount || 0);
      return bal + original;
    }
    return bal;
  };

  // Helper: check if amount is valid (used for button enable/disable)
  const isAmountValid = () => {
    const currentAmount = parseFloat(amount || 0);
    const balanceToCheck = computeBalanceToCheck();

    return (
      currentAmount > 0 &&
      currentAmount <= balanceToCheck &&
      currentAmount <= limit
    );
  };

  // Validate and return firstError message (so handleSubmit can show it immediately)
  const validateForm = () => {
    let tempErrors = {};
    let isValid = true;

    const currentAmount = parseFloat(amount || 0);
    const balanceToCheck = computeBalanceToCheck();

    if (!particulars.trim()) {
      tempErrors.particulars = "Remarks is required.";
      isValid = false;
    }

    if (!amount || isNaN(currentAmount) || currentAmount <= 0) {
      tempErrors.amount = "Amount must be a positive number.";
      isValid = false;
    } else {
      if (currentAmount > balanceToCheck) {
        tempErrors.amount = `Amount exceeds remaining balance. Only ₹${balanceToCheck.toFixed(2)} left.`;
        isValid = false;
      } else if (currentAmount > limit) {
        tempErrors.amount = `Amount exceeds department limit. Max allowed ₹${limit.toFixed(2)}.`;
        isValid = false;
      }
    }

    if (!billDate) {
      tempErrors.billDate = "Bill Date is required.";
      isValid = false;
    } else if (billDate > new Date()) {
      tempErrors.billDate = "Bill Date cannot be in the future.";
      isValid = false;
    }

    // if (!categoryId) {
    //   tempErrors.categoryId = "Category is required.";
    //   isValid = false;
    // }

    if (!billNo.trim()) {
      tempErrors.billNo = "Bill No. is required.";
      isValid = false;
    } 
    // else if (!/^[a-zA-Z0-9]+$/.test(billNo)) {
    //   tempErrors.billNo = "Bill No. must be alphanumeric.";
    //   isValid = false;
    // }

    // if (!expenseToEdit && selectedFiles.length === 0) {
    //   tempErrors.files = "At least one attachment is required.";
    //   isValid = false;
    // }
    
   if (existingAttachments.length + selectedFiles.length === 0) { // MODIFIED LINE
      tempErrors.files = "At least one attachment is required.";
      isValid = false;
    }

    if (selectedFiles.length > 0) {
      const MAX_FILE_SIZE = 4 * 1024 * 1024;
      const ALLOWED_FILE_TYPES = ['application/pdf'];


      selectedFiles.forEach((file) => {
        if (file.size > MAX_FILE_SIZE) {
          tempErrors.files = (tempErrors.files || '') + `${file.name} is larger than 4MB. `;
          isValid = false;
        }
        if (!ALLOWED_FILE_TYPES.includes(file.type)) {
          tempErrors.files = (tempErrors.files || '') + `${file.name} has an unsupported type. `;
          isValid = false;
        }
      });
    }

    setErrors(tempErrors);
    // return both boolean and first error message
    const firstError = Object.values(tempErrors)[0] || '';
    return { isValid, firstError };
  };

  const handleFileChange = (event) => {
    const files = Array.from(event.target.files);
    setSelectedFiles((prev) => [...prev, ...files]);
    setErrors((prev) => ({ ...prev, files: '' }));
  };

  const handleRemoveSelectedFile = (fileName) => {
    setSelectedFiles((prev) => prev.filter((file) => file.name !== fileName));
  };

  const handleRemoveExistingAttachment = (attachment) => {
    setAttachmentToDelete(attachment);
    setDeleteAttachConfirmOpen(true);
  };

  const handleDeleteAttachmentConfirm = async () => {
    if (attachmentToDelete) {
      try {
        await expenseApi.deleteAttachment(attachmentToDelete.attachmentId, token);
        setExistingAttachments((prev) =>
          prev.filter((att) => att.attachmentId !== attachmentToDelete.attachmentId)
        );
        setSnackbarMessage('Attachment successfully removed.');
        setSnackbarSeverity('success');
        setSnackbarOpen(true);
      } catch (error) {
        console.error("Failed to delete attachment:", error);
        setSnackbarMessage('Failed to remove attachment.');
        setSnackbarSeverity('error');
        setSnackbarOpen(true);
      } finally {
        setAttachmentToDelete(null);
        setDeleteAttachConfirmOpen(false);
      }
    }
  };

  const handleDeleteAttachmentCancel = () => {
    setAttachmentToDelete(null);
    setDeleteAttachConfirmOpen(false);
  };

  // New function to handle secure attachment viewing
  const handleAttachmentClick = async (attachment) => {
    try {
      const blob = await expenseApi.getAttachment(attachment.filePath, token);
      const fileUrl = URL.createObjectURL(blob);
      window.open(fileUrl, '_blank');
      // Revoke the temporary URL after a short delay
      setTimeout(() => URL.revokeObjectURL(fileUrl), 5000);
    } catch (error) {
      console.error("Error fetching attachment:", error);
      setSnackbarMessage("Failed to load attachment.");
      setSnackbarSeverity('error');
      setSnackbarOpen(true);3
    }
  };


  // const handleSubmit = async (e) => {
  //   e.preventDefault();

  //   const { isValid, firstError } = validateForm();
  //   if (!isValid) {
  //     setSnackbarMessage(firstError || 'Please correct the errors in the form.');
  //     setSnackbarSeverity('error');
  //     setSnackbarOpen(true);
  //     return;
  //   }

  //   // Common expense data to be used for both updates and new submissions
  //   const expenseData = {
  //     Particulars: particulars,
  //     // Description: description,
  //     Amount: parseFloat(amount),
  //     BillNo: billNo,
  //     BillDate: billDate ? billDate.toISOString() : null,
  //     CategoryId: categoryId,
  //     DepartmentId: departmentId,
  //     Status: expenseToEdit ? expenseToEdit.status : 'Pending',
  //   };

  //   try {
  //     if (expenseToEdit) {
  //       // Handle update case
  //       if (selectedFiles.length > 0) {
  //         // If new files are selected, use FormData to send data and files
  //         const formData = new FormData();
  //         for (const key in expenseData) {
  //           if (expenseData[key] !== null && expenseData[key] !== undefined) {
  //             formData.append(key, expenseData[key]);
  //           }
  //         }
  //         selectedFiles.forEach(file => {
  //           formData.append('Files', file);
  //         });
          
  //         await expenseApi.updateExpenseWithFiles(expenseToEdit.expenseId, formData, token);
  //         setSnackbarMessage('Expense and new attachments updated successfully!');
  //       } else {
  //         // If no new files, send a standard JSON update request
  //         await expenseApi.updateExpense(
  //           expenseToEdit.expenseId,
  //           expenseData,
  //           token
  //         );
  //         setSnackbarMessage('Expense updated successfully!');
  //       }
  //     } else {
  //       // Handle new expense case (existing code)
  //       const formData = new FormData();
  //       for (const key in expenseData) {
  //         if (expenseData[key] !== null && expenseData[key] !== undefined) {
  //           formData.append(key, expenseData[key]);
  //         }
  //       }
  //       if (departmentId) {
  //         formData.append('DepartmentId', departmentId);
  //       }
  //       selectedFiles.forEach((file) => {
  //         formData.append('Files', file);
  //       });
  //       await expenseApi.submitExpenseWithFiles(formData, token);
  //       setSnackbarMessage('Expense submitted successfully!');
  //     }

  //     setSnackbarSeverity('success');
  //     setSnackbarOpen(true);
  //     onSubmitSuccess();
  //   } catch (error) {
  //     console.error('Failed to submit/update expense:', error);
  //     if (error.response?.data?.errors) {
  //       let errorMessage = 'Failed to submit/update expense: ';
  //       for (const key in error.response.data.errors) {
  //         errorMessage += `${key}: ${error.response.data.errors[key].join(', ')} `;
  //       }
  //       setSnackbarMessage(errorMessage.trim());
  //     } else if (typeof error.response?.data === 'string') {
  //       setSnackbarMessage(`Error: ${error.response.data}`);
  //     } else {
  //       setSnackbarMessage('Failed to submit/update expense. Please try again.');
  //     }
  //     setSnackbarSeverity('error');
  //     setSnackbarOpen(true);
  //   }
  // };


  const handleSubmit = async (e) => {
  e.preventDefault();

  const { isValid, firstError } = validateForm();
  if (!isValid) {
    setSnackbarMessage(firstError || 'Please correct the errors in the form.');
    setSnackbarSeverity('error');
    setSnackbarOpen(true);
    return;
  }

 let billDateISO = null;
  if (billDate) {
    // 1. Get the components of the date (Year, Month, Day) from the local time
    const year = billDate.getFullYear();
    const month = billDate.getMonth();
    const day = billDate.getDate();

    // 2. Create a NEW Date object using the UTC methods, forcing it to be
    //    the start of the day in UTC. This date object will NOT be affected
    //    by the client's timezone when calling toISOString().
    const utcDate = new Date(Date.UTC(year, month, day));
    
    // 3. Convert this new UTC-set date to the ISO string format.
    billDateISO = utcDate.toISOString();
    // Example: For Oct 1, 2025, this will be "2025-10-01T00:00:00.000Z"
  }

  // console.log("Converted selectedMonth:", month);
  // Common expense data
  const expenseData = {
    Particulars: particulars,
    Amount: parseFloat(amount),
    BillNo: billNo,
    BillDate: billDateISO,
    CategoryId: categoryId ? categoryId : null,
    DepartmentId: departmentId,
    Status: expenseToEdit ? expenseToEdit.status : 'Pending',
  };

  try {
    if (expenseToEdit) {
      // Handle update case
      if (selectedFiles.length > 0) {
        // Use FormData when there are new files
        const formData = new FormData();
        formData.append("ExpenseDataJson", JSON.stringify(expenseData));
        selectedFiles.forEach(file => {
          formData.append("Files", file);
        });

        await expenseApi.updateExpenseWithFiles(expenseToEdit.expenseId, formData, token);
        setSnackbarMessage('Expense and new attachments updated successfully!');
      } else {
        // If no new files, send JSON update
        await expenseApi.updateExpense(
          expenseToEdit.expenseId,
          expenseData,
          token
        );
        setSnackbarMessage('Expense updated successfully!');
      }
    } else {
      // Handle new expense case
      const formData = new FormData();
      formData.append("ExpenseDataJson", JSON.stringify(expenseData));
      if (departmentId) {
        formData.append('DepartmentId', departmentId);
      }
         if (selectedMonth) {
            formData.append('SelectedMonth', selectedMonth);
        }
        if (selectedYear) {
            formData.append('SelectedYear', selectedYear);
        }
      selectedFiles.forEach((file) => {
        formData.append('Files', file);
      });

      await expenseApi.submitExpenseWithFiles(formData, token);
      setSnackbarMessage('Expense submitted successfully!');
    }

    setSnackbarSeverity('success');
    setSnackbarOpen(true);
    onSubmitSuccess();
  } catch (error) {
    console.error('Failed to submit/update expense:', error);
    if (error.response?.data?.errors) {
      let errorMessage = 'Failed to submit/update expense: ';
      for (const key in error.response.data.errors) {
        errorMessage += `${key}: ${error.response.data.errors[key].join(', ')} `;
      }
      setSnackbarMessage(errorMessage.trim());
    } else if (typeof error.response?.data === 'string') {
      setSnackbarMessage(`Error: ${error.response.data}`);
    } else {
      setSnackbarMessage('Failed to submit/update expense. Please try again.');
    }
    setSnackbarSeverity('error');
    setSnackbarOpen(true);
  }
};


  const handleSnackbarClose = (_, reason) => {
    if (reason === 'clickaway') return;
    setSnackbarOpen(false);
  };
  // ... all your state + useEffects remain unchanged

  return (
    <Box
      component="form"
      onSubmit={handleSubmit}
      sx={{
        position: 'relative',
        p: { xs: 2, sm: 3 },
        background: 'linear-gradient(to bottom right, #e0f2fe, #f3e8ff)',
        borderRadius: 3,
        boxShadow: 6,
      }}
    >
      {/* Close Button */}
      <IconButton
        onClick={onClose}
        sx={{
          position: 'absolute',
          top: 12,
          right: 12,
          color: '#4f46e5',
          // bgcolor: 'white',
          boxShadow: 1,
          '&:hover': { bgcolor: '#eef2ff' },
        }}
      >
        <CloseIcon />
      </IconButton>

      {/* Title */}
      <Typography
        variant="h5"
        gutterBottom
        fontWeight="bold"
        color="#4f46e5"
        textAlign="center"
      >
        {expenseToEdit ? 'Edit Expense' : 'Submit New Expense'}
      </Typography>

      {/* Fields */}
      <TextField
        fullWidth
        label="Description"
        value={particulars}
        onChange={(e) => setParticulars(e.target.value)}
        margin="normal"
        multiline
        rows={2}
        required
        error={!!errors.particulars}
        helperText={errors.particulars}
        // sx={{ bgcolor: 'white', borderRadius: 2 }}
      />

      <TextField
        fullWidth
        label="Amount"
        value={amount}
        type="number"
        onChange={(e) => {
          const value = e.target.value;
          if (value === '' || /^\d*\.?\d*$/.test(value)) {
            setAmount(value);
            setErrors({ ...errors, amount: '' });
          }
        }}
        onKeyDown={(e) => {
          // Block minus, plus, and 'e' (common in number inputs)
          if (['-', '+', 'e'].includes(e.key)) {
            e.preventDefault();
          }
        }}
        margin="normal"
        required
        error={!!errors.amount}
        helperText={
          errors.amount ||
          `Balance: ₹${bal.toFixed(2)} | Limit: ₹${limit.toFixed(2)}`
        }
        // sx={{ bgcolor: 'white', borderRadius: 2 }}
      />

      <TextField
        fullWidth
        label="Bill No."
        value={billNo}
        onChange={(e) => {
          setBillNo(e.target.value);
          setErrors({ ...errors, billNo: '' });
        }}
        margin="normal"
        error={!!errors.billNo}
        helperText={errors.billNo}
        // sx={{ bgcolor: 'white', borderRadius: 2 }}
      />

      <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={enIN}>
        <DatePicker
          label="Bill Date"
          value={billDate}
          onChange={(newValue) => {
            setBillDate(newValue);
            setErrors({ ...errors, billDate: '' });
          }}
          maxDate={new Date()}
          renderInput={(params) => (
            <TextField
              {...params}
              fullWidth
              margin="normal"
              required
              error={!!errors.billDate}
              helperText={errors.billDate}
              // sx={{ bgcolor: 'white', borderRadius: 2 }}
            />
          )}
        />
      </LocalizationProvider>

      <FormControl
        fullWidth
        margin="normal"
        // required
        error={!!errors.categoryId}
        // sx={{ bgcolor: 'white', borderRadius: 2 }}
      >
        <InputLabel>Category</InputLabel>
        <Select
          label="Category"
          value={categoryId}
          onChange={(e) => {
            setCategoryId(e.target.value);
            setErrors({ ...errors, categoryId: '' });
          }}
        >
          {categories.map((cat) => (
            <MenuItem key={cat.categoryId} value={cat.categoryId}>
              {cat.categoryName}
            </MenuItem>
          ))}
        </Select>
        {errors.categoryId && (
          <Typography color="error" variant="caption">
            {errors.categoryId}
          </Typography>
        )}
      </FormControl>

      {/* Existing Attachments */}
      {expenseToEdit && existingAttachments.length > 0 && (
        <Box sx={{ mt: 2, mb: 1 }}>
          <Typography variant="subtitle1" fontWeight="600">
            Attached Files:
          </Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            {existingAttachments.map((att) => (
              <Chip
                key={att.attachmentId}
                // label={att.fileName}
                 label={cleanFileName(att.fileName)}
                onClick={() => handleAttachmentClick(att)}
                clickable
                onDelete={() => handleRemoveExistingAttachment(att)}
                deleteIcon={<DeleteIcon />}
                color="info"
                variant="outlined"
                size="small"
                sx={{
                  '& .MuiChip-label': { textDecoration: 'underline' },
               
                }}
              />
            ))}
          </Box>
        </Box>
      )}

      {/* Upload Button */}
      <Box sx={{ mt: 2, mb: 1 }}>
        <input
          type="file"
          multiple
          accept=".pdf, .jpeg, .jpg, .png"
          onChange={handleFileChange}
          style={{ display: 'none' }}
          id="file-upload-input"
          ref={fileInputRef}
        />
        <Button
          variant="outlined"
          component="label"
          htmlFor="file-upload-input"
          startIcon={<AttachFileIcon />}
          fullWidth
          sx={{
            py: 1.5,
            borderColor: '#6366f1',
            color: '#6366f1',
            // bgcolor: 'white',
            borderRadius: 2,
            fontWeight: 600,
            textTransform: 'none',
            '&:hover': {
              borderColor: '#4f46e5',
              color: '#4f46e5',
              bgcolor: '#eef2ff',
            },
          }}
          onClick={() => (fileInputRef.current.value = null)}
        >
          {expenseToEdit
            ? 'Add More Files (PDF, JPEG, PNG, max 4MB each)'
            : 'Upload Bill/Receipt (PDF, JPEG, PNG, max 4MB each)'}
        </Button>
        {errors.files && (
          <Typography color="error" variant="caption">
            {errors.files}
          </Typography>
        )}
      </Box>

      {/* Selected Files */}
      {selectedFiles.length > 0 && (
        <Box sx={{ mt: 1, display: 'flex', flexWrap: 'wrap', gap: 1 }}>
          {selectedFiles.map((file, index) => (
            <Chip
              key={file.name + index}
              label={file.name}
              onDelete={() => handleRemoveSelectedFile(file.name)}
              deleteIcon={<DeleteIcon />}
              color="primary"
              variant="outlined"
              size="small"
              sx={{ bgcolor: 'white' }}
            />
          ))}
        </Box>
      )}

      {/* Submit Button */}
      <Button
        variant="contained"
        color="primary"
        type="submit"
        fullWidth
          sx={{
          mt: 2,
          borderRadius: '8px',
          background: 'linear-gradient(to right, #6366f1, #a78bfa)',
          color: 'white',
          '&:hover': { background: 'linear-gradient(to right, #4f46e5, #8b5cf6)' },
        }}
      >
        {expenseToEdit ? 'Update Expense' : 'Submit Expense'}
      </Button>

      {/* Snackbar */}
      <Snackbar
        open={snackbarOpen}
        autoHideDuration={6000}
        onClose={handleSnackbarClose}
      >
        <Alert
          onClose={handleSnackbarClose}
          severity={snackbarSeverity}
          sx={{ width: '100%' }}
        >
          {snackbarMessage}
        </Alert>
      </Snackbar>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteAttachConfirmOpen}
        onClose={handleDeleteAttachmentCancel}
      >
        <DialogTitle fontWeight="bold" color="#4f46e5">
          Confirm Removal
        </DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to remove the attachment "
            {attachmentToDelete?.fileName}"? This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleDeleteAttachmentCancel} color="primary">
            Cancel
          </Button>
          <Button onClick={handleDeleteAttachmentConfirm} color="error">
            Remove
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
