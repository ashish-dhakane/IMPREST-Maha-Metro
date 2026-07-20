// Import necessary React hooks for state, side effects, and references
import React, { useState, useEffect, useRef } from 'react';
// Import Material-UI components for layout, inputs, feedback, and typography
import {
  TextField, Button, Box, IconButton,
  Alert, Snackbar, Chip,
  Divider, Autocomplete, Typography,
  Paper, Stack, Tooltip,
} from '@mui/material';
// Import Material-UI icons for the UI buttons
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import DeleteIcon from '@mui/icons-material/Delete';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import SaveOutlinedIcon from '@mui/icons-material/SaveOutlined';
import SendIcon from '@mui/icons-material/Send';
// Import custom authentication context hook
import { useAuth } from '../contexts/AuthContext';
// Import API helper modules for backend requests
import expenseApi from '../api/expenseApi';
import categoryApi from '../api/categoryApi';
import departmentApi from '../api/departmentApi';
import departmentManagerApi from '../api/departmentManagerApi';
// Import localization and date picker components from MUI X
import { LocalizationProvider, DatePicker } from '@mui/x-date-pickers';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
// Import Indian English locale for date formatting
import { enIN } from 'date-fns/locale';
// Import the Monthly Balance Dialog component
import MonthlyBalanceDialog from './MonthlyBalanceDialog';

// Helper function to create a new, empty imprest line item object
const createNewImprestItem = () => ({
  id: Date.now(), // Generate a unique ID based on current timestamp
  particulars: '', // Initialize empty description
  description: '', // Initialize empty long description
  amount: '', // Initialize empty amount
  billNo: '', // Initialize empty bill number
  billDate: null, // Initialize bill date as null
  categoryId: '', // Initialize empty category
  attachments: [], // Initialize empty attachments array
  errors: {}, // Initialize empty errors object for validation
});

// Define maximum file size for attachments (4 Megabytes)
const MAX_FILE_SIZE = 4 * 1024 * 1024;
// Define allowed MIME types for file uploads (only PDF allowed)
const ALLOWED_FILE_TYPES = ['application/pdf'];

// Configuration object for table column widths and labels to maintain consistency
const COL = {
  no:     { width: 44,  label: '#' }, // Column for row number
  desc:   { width: 280, label: 'Description *' }, // Column for particulars
  cat:    { width: 160, label: 'Category' }, // Column for category dropdown
  amt:    { width: 120, label: 'Amount (₹) *' }, // Column for amount
  bill:   { width: 110, label: 'Bill No. *' }, // Column for bill number
  date:   { width: 148, label: 'Bill Date *' }, // Column for bill date picker
  attach: { width: 120, label: 'Bill File' }, // Column for file attachment
  del:    { width: 48,  label: '' }, // Column for delete button
};

// Reusable Table Header component with custom styling
const TH = ({ children, width, align = 'left' }) => (
  <th style={{
    width, minWidth: width, // Enforce fixed width
    padding: '10px 10px', // Set padding inside header cells
    textAlign: align, // Align text dynamically
    fontSize: '0.72rem', // Set smaller font size for headers
    fontWeight: 700, // Make text bold
    color: '#475569', // Set dark slate gray text color
    textTransform: 'uppercase', // Capitalize all text
    letterSpacing: '0.06em', // Add slight letter spacing
    background: '#F1F5F9', // Light grayish-blue background
    borderBottom: '2px solid #E2E8F0', // Thicker bottom border for separation
    whiteSpace: 'nowrap', // Prevent text from wrapping
    position: 'sticky', // Make header sticky
    top: 0, // Stick to the top of the scroll container
    zIndex: 2, // Keep above table body rows
  }}>
    {children} {/* Render inner content */}
  </th>
);

// Reusable Table Data cell component with custom styling
const TD = ({ children, width, align = 'left', style = {} }) => (
  <td style={{
    width, minWidth: width, // Enforce fixed width
    padding: '8px 8px', // Standard padding
    verticalAlign: 'top', // Align content to the top
    textAlign: align, // Align text dynamically
    borderBottom: '1px solid #F1F5F9', // Light bottom border for rows
    ...style, // Spread any additional custom styles
  }}>
    {children} {/* Render inner content */}
  </td>
);

// Main ImprestForm component export
export default function ImprestForm({
  onBack, // Prop function to handle going back to the previous screen
  onSubmitSuccess, // Prop function triggered after successful submission
  balance = 0, // Initial monthly balance prop
  cashInHand = 0, // Initial cash in hand prop
  cashInBank = 0, // Initial cash in bank prop
  onOpenDraft, // Prop function to route back to an existing month's draft view
}) {
  // Extract auth token and current user details from context
  const { token, user } = useAuth();
  // Extract department ID safely from user object
  const departmentId = user?.departmentId;
  
  // State for tracking rows of imprest items, initialized with one empty row
  const [imprestItems, setImprestItems] = useState([createNewImprestItem()]);
  // State for storing the list of available categories fetched from API
  const [categories, setCategories] = useState([]);
  // State to hold the financial limit for the user's department
  const [departmentLimit, setDepartmentLimit] = useState(0);
  
  // State to control Snackbar visibility for notifications
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  // State to hold the message text for the Snackbar
  const [snackbarMessage, setSnackbarMessage] = useState('');
  // State to set the color/severity of the Snackbar (success, error, warning)
  const [snackbarSeverity, setSnackbarSeverity] = useState('success');
  
  // State to store the ID of the manager who needs to approve this imprest
  const [selectedApproverId, setSelectedApproverId] = useState('');
  // Ref object to hold references to hidden file input elements for attachments
  const itemFileInputRefs = useRef({});

  // State to manage cash in hand input value
  const [cashInHandValue, setCashInHandValue] = useState(cashInHand);
  // State to manage cash in bank input value
  const [cashInBankValue, setCashInBankValue] = useState(cashInBank);
  // State to manage total monthly balance value
  const [monthlyBalanceValue, setMonthlyBalanceValue] = useState(balance);
  // State to control the visibility of the Monthly Balance Dialog
  const [isBalanceDialogOpen, setIsBalanceDialogOpen] = useState(false);

  // State to track if the user has already submitted an imprest this month
  const [alreadySubmittedThisMonth, setAlreadySubmittedThisMonth] = useState(false);
  // States to track if an unsubmitted draft exists for this period
  const [hasDraftThisMonth, setHasDraftThisMonth] = useState(false);
  const [draftBatchId, setDraftBatchId] = useState(null);

  // Effect to sync component state when external balance props change
  useEffect(() => {
    setCashInHandValue(cashInHand); // Update cash in hand
    setCashInBankValue(cashInBank); // Update cash in bank
    setMonthlyBalanceValue(balance); // Update total balance
  }, [cashInHand, cashInBank, balance]); // Dependency array: runs when these props change

  // Effect to fetch categories and department limits on component mount
  useEffect(() => {
    // Async function to fetch dropdown categories
    const fetchCategories = async () => {
      if (!token) return; // Exit if no token exists
      try {
        const data = await categoryApi.getAllCategories(token); // Make API call
        setCategories(data); // Store results in state
      } catch (error) {
        console.error('Error fetching categories:', error); // Log any errors
      }
    };
    
    // Async function to fetch the department's monetary limit
    const fetchDepartmentLimit = async () => {
      if (!token || !departmentId) return; // Exit if missing auth or context
      try {
        const data = await departmentApi.getDepartmentById(departmentId, token); // Fetch dept details
        const dept = data?.data || data; // Extract dept object
        setDepartmentLimit(dept.limit_amount || dept.limit || 0); // Set the limit in state
      } catch (error) {
        setDepartmentLimit(0); // Fallback to 0 on failure
      }
    };
    
    fetchCategories(); // Execute category fetch
    fetchDepartmentLimit(); // Execute limit fetch
  }, [token, departmentId]); // Re-run if token or dept ID changes

  // Effect to fetch the department manager ID for routing the approval
  useEffect(() => {
    const fetchDepartmentManager = async () => {
      try {
        // Fetch manager details based on user's department
        const data = await departmentManagerApi.getManagerForDepartment(departmentId, token);
        // Safely extract the manager's ID from various possible response formats
        const managerId = data?.manager_id || data?.managerId || data?.userId || data?.manager?.userId;
        setSelectedApproverId(managerId); // Save ID to state for form submission
      } catch (e) {
        console.error('Failed to fetch department manager:', e); // Log failure silently
      }
    };
    if (departmentId && token) fetchDepartmentManager(); // Trigger if dependencies are met
  }, [token, departmentId]); // Re-run if token or dept ID changes

  // Effect to check submission status and unsubmitted drafts for the current month
  useEffect(() => {
    const checkExistingSubmission = async () => {
      if (!token) return;
      try {
        const result = await expenseApi.checkMySubmission(token);
        setAlreadySubmittedThisMonth(result.alreadySubmitted || false);
        setHasDraftThisMonth(result.hasDraft || false);
        setDraftBatchId(result.draftBatchId || null);
      } catch (e) {
        console.error('Submission check failed:', e);
      }
    };
    checkExistingSubmission();
  }, [token]);

  // Function to add a new blank row to the form
  const handleAddItem = () => setImprestItems(prev => [...prev, createNewImprestItem()]);

  // Function to remove a row by its unique ID
  const handleRemoveItem = (id) => {
    if (imprestItems.length > 1) // Prevent deleting the very last row
      setImprestItems(prev => prev.filter(item => item.id !== id)); // Filter out the deleted row
  };

  // Function to update a specific field of a specific row item
  const handleItemChange = (id, field, value) => {
    setImprestItems(prev =>
      prev.map(item =>
        // If IDs match, update the field and clear any existing validation error for that field
        item.id === id ? { ...item, [field]: value, errors: { ...item.errors, [field]: '' } } : item
      )
    );
  };

  // Function to handle file selection for a specific row
  const handleItemFileChange = (itemId, event) => {
    const file = event.target.files[0]; // Get the selected file
    if (!file) return; // Exit if user cancelled dialog
    
    // Validate file size against the maximum allowed
    if (file.size > MAX_FILE_SIZE) { alert(`${file.name} exceeds 4MB limit.`); return; }
    // Validate file type (must be PDF)
    if (!ALLOWED_FILE_TYPES.includes(file.type)) { alert(`Only PDF files are allowed.`); return; }
    
    // Save file to the row's attachments array
    handleItemChange(itemId, 'attachments', [file]);
    // Reset the actual input element so the same file could be selected again if removed
    if (itemFileInputRefs.current[itemId]) itemFileInputRefs.current[itemId].value = null;
  };

  // Function to remove a selected file from a row
  const handleRemoveItemFile = (itemId) => handleItemChange(itemId, 'attachments', []);

  // Calculate the total sum of all amounts entered in the form
  const totalAmount = imprestItems.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);
  // Determine if the total amount exceeds the allowed departmental limit
  const overLimit = departmentLimit > 0 && totalAmount > departmentLimit;

  // Function to validate all rows before submission
  const validateForm = () => {
    let overallIsValid = true; // Flag tracking global validity
    let firstError = ''; // Store the very first error message encountered
    
    // Loop through and validate each item
    const validatedItems = imprestItems.map(item => {
      let tempErrors = {}; // Temporary error object for current row
      const currentAmount = parseFloat(item.amount || 0); // Parse amount
      
      // Check if description is empty
      if (!item.particulars.trim()) { tempErrors.particulars = 'Required'; overallIsValid = false; }
      // Check if amount is invalid, 0, or negative
      if (!item.amount || isNaN(currentAmount) || currentAmount <= 0) { tempErrors.amount = 'Must be > 0'; overallIsValid = false; }
      // Check if bill date is missing
      if (!item.billDate) { tempErrors.billDate = 'Required'; overallIsValid = false; }
      // Check if bill date is in the future
      else if (item.billDate > new Date()) { tempErrors.billDate = 'Cannot be future'; overallIsValid = false; }
      // Check if bill number is missing
      if (!item.billNo.trim()) { tempErrors.billNo = 'Required'; overallIsValid = false; }
      
      // Save the first error string for the snackbar notification
      if (!firstError && Object.keys(tempErrors).length) firstError = Object.values(tempErrors)[0];
      
      return { ...item, errors: tempErrors }; // Return item with its new errors object
    });
    
    setImprestItems(validatedItems); // Update state to trigger UI red borders/messages
    return { isValid: overallIsValid, firstError }; // Return validation result
  };

  // Function to construct FormData payload for the API
  const buildFormData = (isDraft) => {
    const formData = new FormData(); // Initialize multipart form data
    const now = new Date(); // Get current date
    const monthOfExpense = now.toLocaleString('en-US', { month: 'long', year: 'numeric' }); // E.g., 'June 2026'
    
    // Map internal UI state into backend-expected JSON structure
    const lineItems = imprestItems.map(item => {
      let billDateString = null;
      if (item.billDate) {
        const d = new Date(item.billDate); // Clone date
        d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); // Adjust for timezone offset
        billDateString = d.toISOString().split('T')[0]; // Format as YYYY-MM-DD
      }
      return {
        department_id: departmentId, // Attach department ID
        workflow_status: isDraft ? 0 : 1, // 0 for draft, 1 for submitted
        status: isDraft ? 'Draft' : 'Pending', // Text status
        particulars: item.particulars, // The text description
        amount: parseFloat(item.amount || 0), // The numerical amount
        bill_no: item.billNo, // Bill tracking number
        bill_date: billDateString, // Date of the bill
        category_id: item.categoryId || null, // Optional category ID
        expense_date: billDateString, // Using bill date as expense date
        month_of_expense: monthOfExpense, // Store the month tracking string
      };
    });
    
    // Append the JSON array of items as a string to the FormData
    formData.append('ExpenseDataJson', JSON.stringify(lineItems));
    // Append a semi-random batch ID to group these expenses
    formData.append('BatchReferenceId', Date.now() % 1000000);
    
    // If submitting for real, attach the manager ID it needs to go to
    if (!isDraft) formData.append('ApproverId', selectedApproverId);
    
    // Append actual binary files to the form data
    imprestItems.forEach((item, index) => {
      if (item.attachments?.[0] instanceof File) // Check if valid file object exists
        formData.append(`BillFile_${index}`, item.attachments[0], item.attachments[0].name); // Append with index matching JSON array
    });
    
    return formData; // Return ready-to-send payload
  };

  // Handler for saving progress as a Draft
  const handleSubmitDraft = async (e) => {
    e.preventDefault(); // Prevent default browser form submission
    try {
      await expenseApi.submitBulkExpensesDraft(buildFormData(true), token); // Send draft payload
      setSnackbarMessage('Imprest saved as draft!'); // Set success message
      setSnackbarSeverity('success'); // Green snackbar
      setSnackbarOpen(true); // Show snackbar
      onSubmitSuccess(); // Trigger parent success callback
    } catch (error) {
      // Extract error message from response or fallback to generic
      const msg = error?.response?.data?.message || error?.message || '';
      setSnackbarMessage(msg || 'Failed to save draft.'); // Set error message
      setSnackbarSeverity('error'); // Red snackbar
      setSnackbarOpen(true); // Show snackbar
    }
  };

  // Handler for final submission for approval
  const handleSubmit = async (e) => {
    e.preventDefault(); // Prevent default browser form submission
    const { isValid, firstError } = validateForm(); // Run validation checks
    
    if (!isValid) { // If validation fails
      setSnackbarMessage(firstError || 'Please fill all required fields.'); // Alert user
      setSnackbarSeverity('error'); // Red snackbar
      setSnackbarOpen(true); // Show snackbar
      return; // Stop execution
    }
    
    try {
      await expenseApi.submitBulkExpenses(buildFormData(false), token); // Send final payload
      setSnackbarMessage('Imprest submitted for approval!'); // Success message
      setSnackbarSeverity('success'); // Green snackbar
      setSnackbarOpen(true); // Show snackbar
      onSubmitSuccess(); // Trigger parent success callback to close form/refresh list
    } catch (error) {
      const msg = error?.response?.data?.message || error?.message || '';
      setSnackbarMessage(msg || 'Failed to submit imprest.'); // Error message
      // Show warning (yellow) if a 409 conflict happened, else error (red)
      setSnackbarSeverity(error?.response?.status === 409 ? 'warning' : 'error');
      setSnackbarOpen(true); // Show snackbar
    }
  };

  // Handler to update the global monthly balance via dialog
  const handleConfirmMonthlyBalance = async (hand, bank) => {
    if (hand > 1000) { // Business rule: Max cash in hand
      setSnackbarMessage('Cash in Hand cannot exceed ₹1,000.'); // Set error
      setSnackbarSeverity('error'); // Red snackbar
      setSnackbarOpen(true); // Show snackbar
      return; // Stop execution
    }
    try {
      const now = new Date(); // Get current date for month/year extraction
      // Send balance update to API
      await expenseApi.saveMonthlyBalance(departmentId, now.getFullYear(), now.getMonth() + 1, hand, bank, token);
      
      // Update local UI state to reflect changes
      setCashInHandValue(hand);
      setCashInBankValue(bank);
      setMonthlyBalanceValue(hand + bank);
      
      setSnackbarMessage('Monthly balance saved!'); // Success message
      setSnackbarSeverity('success'); // Green snackbar
      setSnackbarOpen(true); // Show snackbar
      setIsBalanceDialogOpen(false); // Close the dialog
    } catch {
      setSnackbarMessage('Failed to save monthly balance.'); // Error message
      setSnackbarSeverity('error'); // Red snackbar
      setSnackbarOpen(true); // Show snackbar
    }
  };

  // Determine if the current user holds a manager role
  const isManager = user?.role?.toLowerCase() === 'manager';

  return (
    // Main wrapper Box, acts as the HTML form
    <Box
      component="form"
      onSubmit={handleSubmit}
      sx={{
        bgcolor: '#F8FAFC', // Light background color
        minHeight: '100vh', // Full viewport height
        p: { xs: 1.5, sm: 3 }, // Responsive padding
      }}
    >
      {/* ── Card wrapper containing the main form UI ── */}
      <Paper elevation={0} sx={{
        borderRadius: 3, // Rounded corners
        border: '1px solid #E2E8F0', // Light border
        overflow: 'hidden', // Clip overflowing elements
        bgcolor: 'white', // White background for the card
      }}>

        {/* ── Header bar at the top of the card ── */}
        <Box sx={{
          px: 3, py: 2, // Padding
          background: 'linear-gradient(135deg, #1E40AF 0%, #3B82F6 100%)', // Blue gradient
          display: 'flex', // Flex container
          alignItems: 'center', // Center items vertically
          justifyContent: 'space-between', // Push children to opposite ends
        }}>
          {/* Back button and title grouping */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            {/* Back button to return to previous screen */}
            <IconButton onClick={onBack} sx={{ color: 'white', p: 0.5 }}>
              <ArrowBackIcon />
            </IconButton>
            <Box>
              <Typography variant="h6" fontWeight={700} color="white" lineHeight={1.2}>
                Create Imprest
              </Typography>
              {/* Subtitle showing current month/year and user role context */}
              <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.75)' }}>
                {new Date().toLocaleString('en-IN', { month: 'long', year: 'numeric' })}
                {isManager ? ' · Manager Submission' : ' · User Submission'}
              </Typography>
            </Box>
          </Box>

          {/* Budget limit badge, only renders if a limit is set > 0 */}
          {departmentLimit > 0 && (
            <Box sx={{
              bgcolor: 'rgba(255,255,255,0.15)', // Semi-transparent white
              border: '1px solid rgba(255,255,255,0.3)', // Subtle border
              borderRadius: 2, // Rounded corners
              px: 2, py: 0.8, // Padding
              display: 'flex', alignItems: 'center', gap: 1, // Flex layout with gap
            }}>
              <Typography sx={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.8)' }}>
                Dept Limit
              </Typography>
              <Typography sx={{ fontSize: '0.95rem', fontWeight: 700, color: 'white' }}>
                ₹{Number(departmentLimit).toLocaleString('en-IN')}
              </Typography>
            </Box>
          )}
        </Box>

        {/* ── Table area housing the dynamic rows ── */}
        <Box sx={{ px: { xs: 1.5, sm: 2.5 }, pt: 2.5, pb: 1 }}>
          {/* Scrollable container for the HTML table */}
          <Box sx={{ overflowX: 'auto', borderRadius: 2, border: '1px solid #E2E8F0' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
              {/* Colgroup enforces specific column widths defined in the COL constant */}
              <colgroup>
                <col style={{ width: COL.no.width }} />
                <col style={{ width: COL.desc.width }} />
                <col style={{ width: COL.cat.width }} />
                <col style={{ width: COL.amt.width }} />
                <col style={{ width: COL.bill.width }} />
                <col style={{ width: COL.date.width }} />
                <col style={{ width: COL.attach.width }} />
                <col style={{ width: COL.del.width }} />
              </colgroup>
              <thead>
                <tr>
                  {/* Table headers with labels imported from COL constant */}
                  <TH width={COL.no.width} align="center">#</TH>
                  <TH width={COL.desc.width}>Description *</TH>
                  <TH width={COL.cat.width}>Category</TH>
                  <TH width={COL.amt.width} align="right">Amount (₹) *</TH>
                  <TH width={COL.bill.width}>Bill No. *</TH>
                  <TH width={COL.date.width}>Bill Date *</TH>
                  <TH width={COL.attach.width} align="center">Bill File</TH>
                  <TH width={COL.del.width} align="center"></TH>
                </tr>
              </thead>
              <tbody>
                {/* Iterate over imprestItems state to render each dynamic row */}
                {imprestItems.map((item, index) => (
                  // Alternate row background colors for readability
                  <tr key={item.id} style={{ background: index % 2 === 0 ? 'white' : '#FAFBFC' }}>
                    {/* # Index Column */}
                    <TD width={COL.no.width} align="center">
                      <Typography variant="body2" color="text.secondary" fontWeight={600}>
                        {index + 1}
                      </Typography>
                    </TD>

                    {/* Description Input Column */}
                    <TD width={COL.desc.width}>
                      <TextField
                        value={item.particulars} // Bind value
                        onChange={e => handleItemChange(item.id, 'particulars', e.target.value)} // Update state on type
                        multiline // Allow multi-line input
                        minRows={1} // Start at 1 row high
                        maxRows={3} // Auto-expand up to 3 rows
                        size="small" // Small variant
                        fullWidth // Take up entire cell width
                        placeholder="Enter expense details..."
                        inputProps={{ maxLength: 500 }} // Limit characters
                        error={!!item.errors.particulars} // Show red border if validation fails
                        helperText={
                          // Show error message if it exists, otherwise show character count
                          item.errors.particulars
                            ? item.errors.particulars
                            : `${item.particulars.length}/500`
                        }
                        sx={{ '& .MuiOutlinedInput-root': { fontSize: '0.82rem' } }} // Custom font sizing
                      />
                    </TD>

                    {/* Category Selection Dropdown Column */}
                    <TD width={COL.cat.width}>
                      <Autocomplete
                        options={categories} // Provide fetched categories
                        getOptionLabel={o => o.category_name || ''} // How to display option text
                        isOptionEqualToValue={(o, v) => o.category_id === v.category_id} // Equality check
                        value={categories.find(c => c.category_id === item.categoryId) || null} // Controlled value
                        onChange={(_, val) => handleItemChange(item.id, 'categoryId', val ? val.category_id : '')} // Update state
                        renderInput={params => (
                          <TextField
                            {...params}
                            size="small"
                            placeholder="Select..."
                            error={!!item.errors.categoryId} // Validation styling
                            sx={{ '& .MuiOutlinedInput-root': { fontSize: '0.82rem' } }}
                          />
                        )}
                        fullWidth
                      />
                    </TD>

                    {/* Amount Input Column */}
                    <TD width={COL.amt.width} align="right">
                      <TextField
                        value={item.amount} // Bind value
                        type="text" // Use text type to handle decimal parsing cleanly
                        onChange={e => {
                          const v = e.target.value;
                          // Allow empty string or valid decimal numbers only
                          if (v === '' || /^\d*\.?\d*$/.test(v)) handleItemChange(item.id, 'amount', v);
                        }}
                        error={!!item.errors.amount} // Show red border if validation fails
                        helperText={item.errors.amount} // Show error message below input
                        size="small"
                        fullWidth
                        inputProps={{ 
                          inputMode: 'decimal', // Optimize mobile keyboard
                          style: { textAlign: 'right' } // Align text to the right
                        }}
                        sx={{ '& .MuiOutlinedInput-root': { fontSize: '0.82rem' } }}
                      />
                    </TD>

                    {/* Bill Number Input Column */}
                    <TD width={COL.bill.width}>
                      <TextField
                        value={item.billNo} // Bind value
                        onChange={e => handleItemChange(item.id, 'billNo', e.target.value)} // Update state
                        error={!!item.errors.billNo} // Validation styling
                        helperText={item.errors.billNo} // Validation text
                        size="small"
                        fullWidth
                        sx={{ '& .MuiOutlinedInput-root': { fontSize: '0.82rem' } }}
                      />
                    </TD>

                    {/* Bill Date Picker Column */}
                    <TD width={COL.date.width}>
                      <LocalizationProvider dateAdapter={AdapterDateFns} adapterLocale={enIN}>
                        <DatePicker
                          value={item.billDate} // Controlled date object
                          onChange={val => handleItemChange(item.id, 'billDate', val)} // Update state
                          maxDate={new Date()} // Prevent future dates
                          minDate={new Date(new Date().getFullYear(), new Date().getMonth(), 1)} // Restrict to current month
                          slotProps={{
                            textField: {
                              size: 'small',
                              fullWidth: true,
                              error: !!item.errors.billDate, // Validation styling
                              helperText: item.errors.billDate, // Validation text
                              sx: { '& .MuiOutlinedInput-root': { fontSize: '0.82rem' } },
                            },
                          }}
                        />
                      </LocalizationProvider>
                    </TD>

                    {/* PDF Attachment Upload Column */}
                    <TD width={COL.attach.width} align="center">
                      {/* Hidden file input element mapped to reference */}
                      <input
                        type="file"
                        accept=".pdf" // Restrict to PDFs
                        style={{ display: 'none' }} // Hide from view
                        ref={el => (itemFileInputRefs.current[item.id] = el)} // Save ref mapping
                        onChange={e => handleItemFileChange(item.id, e)} // Trigger handler on selection
                      />
                      {/* Render Chip if a file is attached, else render the upload Button */}
                      {item.attachments?.[0] ? (
                        <Chip
                          // Truncate long file names
                          label={item.attachments[0].name.length > 10
                            ? item.attachments[0].name.slice(0, 10) + '…'
                            : item.attachments[0].name}
                          size="small"
                          onDelete={() => handleRemoveItemFile(item.id)} // Trigger removal handler
                          icon={<AttachFileIcon sx={{ fontSize: '0.75rem !important' }} />}
                          sx={{ fontSize: '0.68rem', maxWidth: 110 }}
                        />
                      ) : (
                        <Tooltip title="Upload PDF bill">
                          <Button
                            size="small"
                            variant="outlined"
                            onClick={() => itemFileInputRefs.current[item.id]?.click()} // Programmatically click the hidden input
                            sx={{
                              textTransform: 'none',
                              fontSize: '0.72rem',
                              px: 1, py: 0.4,
                              borderColor: '#CBD5E1',
                              color: '#64748B',
                              '&:hover': { borderColor: '#3B82F6', color: '#3B82F6' },
                            }}
                          >
                            + PDF
                          </Button>
                        </Tooltip>
                      )}
                    </TD>

                    {/* Row Deletion Column */}
                    <TD width={COL.del.width} align="center">
                      <Tooltip title="Remove row">
                        <span>
                          <IconButton
                            size="small"
                            color="error" // Red icon
                            onClick={() => handleRemoveItem(item.id)} // Trigger delete handler
                            disabled={imprestItems.length === 1} // Disable if only 1 row left
                            sx={{ opacity: imprestItems.length === 1 ? 0.3 : 1 }} // Dim when disabled
                          >
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </span>
                      </Tooltip>
                    </TD>
                  </tr>
                ))}
              </tbody>
            </table>
          </Box>

          {/* ── Action bar below the table for Adding Rows and viewing Totals ── */}
          <Box sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            mt: 1.5, mb: 0.5,
            px: 0.5,
          }}>
            {/* Add Row Button */}
            <Button
              onClick={handleAddItem} // Trigger add row handler
              startIcon={<AddCircleOutlineIcon />}
              size="small"
              sx={{
                textTransform: 'none',
                color: '#3B82F6',
                fontWeight: 600,
                fontSize: '0.82rem',
                '&:hover': { bgcolor: '#EFF6FF' },
              }}
            >
              Add Row
            </Button>

            {/* Total Amount Indicator Box */}
            <Box sx={{
              display: 'flex', alignItems: 'center', gap: 1,
              px: 2, py: 0.8,
              borderRadius: 2,
              // Turn background red if over budget, else green
              bgcolor: overLimit ? '#FEF2F2' : '#F0FDF4',
              border: `1px solid ${overLimit ? '#FECACA' : '#BBF7D0'}`,
            }}>
              <Typography variant="body2" color={overLimit ? 'error.main' : 'success.dark'} fontWeight={500}>
                Total
              </Typography>
              {/* Display formatted total currency */}
              <Typography variant="body1" fontWeight={700} color={overLimit ? 'error.main' : 'success.dark'}>
                ₹{totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </Typography>
              {/* Show warning text if limit exceeded */}
              {overLimit && (
                <Typography variant="caption" color="error.main">
                  (exceeds limit)
                </Typography>
              )}
            </Box>
          </Box>
        </Box>

        <Divider sx={{ mx: 2.5 }} />

        {/* ── Footer bar housing the main Save and Submit actions ── */}
        <Box sx={{
          px: { xs: 1.5, sm: 2.5 },
          py: 2,
          display: 'flex',
          gap: 1.5,
          justifyContent: 'flex-end', // Align buttons to the right
          alignItems: 'center',
          bgcolor: '#FAFBFC', // Very light grey background
        }}>
          {/* Cancel/Back Button */}
          <Button
            variant="outlined"
            onClick={onBack}
            size="medium"
            sx={{
              textTransform: 'none',
              borderColor: '#CBD5E1',
              color: '#64748B',
              '&:hover': { borderColor: '#94A3B8', bgcolor: '#F8FAFC' },
            }}
          >
            Cancel
          </Button>

          {/* Save Draft Button (Hidden for Managers) */}
          {!isManager && (
            <Button
              variant="outlined"
              onClick={handleSubmitDraft} // Triggers draft save payload
              size="medium"
              startIcon={<SaveOutlinedIcon />}
              sx={{
                textTransform: 'none',
                fontWeight: 600,
                borderColor: '#6366F1',
                color: '#6366F1',
                '&:hover': { bgcolor: '#EEF2FF', borderColor: '#4F46E5' },
              }}
            >
              Save Draft
            </Button>
          )}

          {/* Draft banner — prompt user to continue their existing draft */}
          {hasDraftThisMonth && !alreadySubmittedThisMonth && (
            <Box sx={{
              display: 'flex', alignItems: 'center', gap: 1.5, mr: 2,
              px: 2, py: 1, borderRadius: 2,
              bgcolor: '#FFF7ED', border: '1px solid #FED7AA',
            }}>
              <Typography variant="caption" sx={{ color: '#92400E', fontWeight: 600 }}>
                You have an unsubmitted draft for this month.
              </Typography>
              {onOpenDraft && (
                <Button
                  size="small" variant="outlined"
                  onClick={() => onOpenDraft(draftBatchId)}
                  sx={{
                    textTransform: 'none', fontSize: '0.72rem',
                    borderColor: '#F97316', color: '#F97316', py: 0.25,
                    '&:hover': { bgcolor: '#FFF7ED', borderColor: '#EA580C' },
                  }}
                >
                  Continue Draft
                </Button>
              )}
            </Box>
          )}

          {/* Submitted banner — block new creation */}
          {alreadySubmittedThisMonth && (
            <Typography variant="caption" color="error" sx={{ mr: 2, fontWeight: 600 }}>
              Your department has already submitted an Imprest Request for this month.
A new request can be created next month.
            </Typography>
          )}

          {/* Final Submit Button */}
          <Button
            type="submit" // Triggers form onSubmit event
            variant="contained"
            size="medium"
            // Disable the button if over limit OR if they already submitted this month
            disabled={overLimit || alreadySubmittedThisMonth}
            endIcon={<SendIcon sx={{ fontSize: '0.9rem !important' }} />}
            sx={{
              textTransform: 'none',
              fontWeight: 700,
              px: 3,
              // Change background color to grey if disabled due to constraints
              background: (overLimit || alreadySubmittedThisMonth) ? '#9CA3AF' : 'linear-gradient(135deg, #1E40AF 0%, #3B82F6 100%)',
              boxShadow: '0 2px 8px rgba(59,130,246,0.4)', // Drop shadow
              '&:hover': {
                // Determine hover state colors based on disabled conditions
                background: (overLimit || alreadySubmittedThisMonth) ? '#9CA3AF' : 'linear-gradient(135deg, #1E3A8A 0%, #2563EB 100%)',
                boxShadow: '0 4px 12px rgba(59,130,246,0.5)', // Stronger drop shadow on hover
              },
            }}
          >
            Submit for Approval
          </Button>
        </Box>
      </Paper>

      {/* Render the external Monthly Balance Dialog Component */}
      <MonthlyBalanceDialog
        open={isBalanceDialogOpen} // Boolean controlling visibility
        onClose={() => setIsBalanceDialogOpen(false)} // Handler to close dialog
        balance={monthlyBalanceValue} // Passing current balance prop
        initialCashInHand={cashInHandValue} // Passing cash in hand prop
        initialCashInBank={cashInBankValue} // Passing cash in bank prop
        onConfirm={handleConfirmMonthlyBalance} // Action to perform on save
      />

      {/* Snackbar component for showing brief, non-intrusive notifications */}
      <Snackbar
        open={snackbarOpen} // Visibility state
        autoHideDuration={6000} // Auto-close after 6 seconds
        onClose={() => setSnackbarOpen(false)} // Close handler
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }} // Position at top-center
      >
        <Alert onClose={() => setSnackbarOpen(false)} severity={snackbarSeverity} sx={{ width: '100%' }}>
          {snackbarMessage} {/* Display dynamic message text */}
        </Alert>
      </Snackbar>
    </Box>
  );
}