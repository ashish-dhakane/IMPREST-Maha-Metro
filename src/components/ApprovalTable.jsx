// Helper function to format currency as Indian Rupees (₹)
const formatCurrency = (amount) => {
    // Ensure amount is a number before formatting
    const numericAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        minimumFractionDigits: 2,
    }).format(numericAmount || 0);
};

import React, { useState, useEffect, useCallback } from 'react';
import {
  Box, Typography, Breadcrumbs, Link, Button,
  Paper, TableContainer, Table, TableHead, TableBody, TableRow, TableCell,
  TextField, InputAdornment, CircularProgress, Dialog, DialogTitle, DialogContent,
  DialogActions, List, ListItem, ListItemIcon, ListItemText, TablePagination, Grid, Card,
  DialogContentText, FormControl, FormHelperText,
  Snackbar, Alert,
  InputLabel, 
  Select,
  MenuItem 
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import DownloadIcon from '@mui/icons-material/Download';
import ClearAllIcon from '@mui/icons-material/ClearAll';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import CurrencyRupeeIcon from '@mui/icons-material/CurrencyRupee';
import WarningIcon from '@mui/icons-material/Warning';
import { CSVLink } from 'react-csv';
// Card Icons
import LocalOfferIcon from '@mui/icons-material/LocalOffer';
import PriceCheckIcon from '@mui/icons-material/PriceCheck';
import BalanceIcon from '@mui/icons-material/Balance';
import MonetizationOnIcon from '@mui/icons-material/MonetizationOn';
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';
import MonthlyBalanceDialog from './MonthlyBalanceDialog';

import { useAuth } from '../contexts/AuthContext';
import { useLocation, useNavigate } from 'react-router-dom';
import expenseApi from '../api/expenseApi';
import departmentApi from '../api/departmentApi'; // <-- NEW IMPORT
import WorkflowTracker from './WorkflowTracker';
import { formatDate } from '../utils/dateFormatter';

// --- DashboardCard Component ---
const DashboardCard = ({ title, value, icon, backgroundColor, textColor }) => (
    <Card 
        sx={{ 
            height: 120, 
            display: 'flex', 
            flexDirection: 'column', 
            justifyContent: 'center', 
            alignItems: 'center', 
            bgcolor: backgroundColor, 
            color: textColor,
            borderRadius: 2, 
            boxShadow: '0 4px 15px rgba(0,0,0,0.1)',
            transition: 'transform 0.2s',
            '&:hover': { transform: 'translateY(-3px)', boxShadow: '0 6px 20px rgba(0,0,0,0.15)' },
            p: 2, 
            textAlign: 'center',
        }}
    >
        {React.cloneElement(icon, { sx: { fontSize: 40, mb: 1 } })} 
        <Typography variant="h5" sx={{ fontWeight: 'bold' }}>{value}</Typography>
        <Typography variant="subtitle2" sx={{ opacity: 0.8 }}>{title}</Typography>
    </Card>
);

const headCells = [
  { id: 'expenseDate', label: 'Expense Date' },
  { id: 'billNo', label: 'Bill No.' },
  { id: 'particulars', label: 'Description' },
  { id: 'amount', label: 'Amount' },
  { id: 'status', label: 'Status' },
  { id: 'category', label: 'Category' },
  { id: 'rejectionReason', label: 'Rejection/Correction Reason' },
  { id: 'actions', label: 'Actions' },
];

const initialFilters = {
  expenseDate: '',
  billNo: '',
  particulars: '',
  amount: '',
  status: '',
};

// Removed the fixed DEPARTMENT_LIMIT constant

const ApprovalTable = ({ onBackClick, cardTitle, initialMonthData }) => {

  const { token, user, globalRefreshTrigger } = useAuth(); 
  const location = useLocation();
  const navigate = useNavigate();

  const monthDataFromLocation = location.state?.monthData || null;
  const monthData = initialMonthData || monthDataFromLocation;
  // console.log("monthData", monthData);
  
  const [data, setData] = useState([]);
  const [selectedExpenses, setSelectedExpenses] = useState([]);
  const [useInitialData, setUseInitialData] = useState(true);
  const [approvers, setApprovers] = useState([]);
  const [selectedApproverId, setSelectedApproverId] = useState('');
  const [allData, setAllData] = useState([]); 
  const [attachments, setAttachments] = useState([]);
  const [monthTitle, setMonthTitle] = useState('');
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [order, setOrder] = useState('desc');
  const [orderBy, setOrderBy] = useState('expenseDate');
  const [filters, setFilters] = useState(initialFilters);
  const [openAttachmentDialog, setOpenAttachmentDialog] = useState(false);
  
  // --- STATE FOR BALANCE DIALOG ---
  const [openBalanceDialog, setOpenBalanceDialog] = useState(false);
  
  // --- STATE FOR ALERTS (SNACKBAR) ---
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');
  const [snackbarSeverity, setSnackbarSeverity] = useState('success');

  // --- STATE FOR WORKFLOW TRACKER ---
  const [trackerOpen, setTrackerOpen] = useState(false);
  const [trackExpenseId, setTrackExpenseId] = useState(null);

  // --- Utility to get current period and department ID ---
  const getCurrentPeriod = (monthData) => {
    // Assuming monthData contains rawMonth (1-12) and rawYear if passed from summary
    if (monthData && monthData.rawMonth && monthData.rawYear) {
        return { month: monthData.rawMonth, year: monthData.rawYear };
    }
    // Fallback: use current date
    const now = new Date();
    return { month: now.getMonth() + 1, year: now.getFullYear() };
  };

  const period = getCurrentPeriod(monthData);
  const currentMonth = period.month;
  const currentYear = period.year;
  // Use departmentId from user object (assuming it's an INT, as expected by C# controller)
  const departmentId = user?.departmentId; 

  // --- Summary Data Initial State (departmentLimit starts at 0) ---
  const [summaryData, setSummaryData] = useState({
      departmentLimit: 0.00, 
      usedTillDate: 0.00,
      balance: 0.00,
      cashInHand: 0.00, 
      cashInBank: 0.00, 
  });

  const exportRows = (data || []).map((row) => ({
    expenseId: row.expenseId,
    expenseDate: row.expenseDate,
    billNo: row.billNo,
    particulars: row.particulars,
    amount: row.amount,
    status: row.status,
    categoryName:
      (row.category && row.category.categoryName) ||
      row.categoryName ||
      'N/A',
  }));

  const exportFileName = `imprest-requests-${currentYear}-${currentMonth}.csv`;

  // --- Helper function to calculate and set summary data ---
  const calculateAndSetSummary = (expenses, departmentLimit, initialCashInHand, initialCashInBank) => {
    // 1. Calculate Used Till Date (Total Amount in Table)
    const totalAmount = expenses.reduce(
        (sum, exp) => sum + (parseFloat(exp.amount) || 0),
        0
    );
    const usedTillDate = parseFloat(totalAmount.toFixed(2));
    
    // 2. Calculate Balance This Month
    // Use the fetched departmentLimit here
    const balance = parseFloat((departmentLimit - usedTillDate).toFixed(2));

    setSummaryData(prev => ({
        ...prev,
        // Set the dynamic limit
        departmentLimit: departmentLimit, 
        usedTillDate: usedTillDate,
        balance: balance,
        // Update cash in hand/bank with values fetched from API
        cashInHand: initialCashInHand !== undefined ? initialCashInHand : prev.cashInHand,
        cashInBank: initialCashInBank !== undefined ? initialCashInBank : prev.cashInBank,
    }));
  };
  // -------------------------------------------------------------------


  const cleanFilters = (filters) =>
    Object.fromEntries(Object.entries(filters).filter(([_, v]) => v !== ''));

  // --- UPDATED: fetchData to fetch department limit and monthly balance ---
  // const fetchData = useCallback(async () => {
  //   if (!token || !departmentId) {
  //     console.warn("Missing authentication token or department ID. Skipping data fetch.");
  //     setLoading(false); 
  //     return;
  //   }
  //   setLoading(true);

  //   let expenses = [];
  //   let attachments = [];
  //   let fetchedDepartmentLimit = 0.00; // Fallback to 0
  //   let fetchedCashInHand = 0.00;
  //   let fetchedCashInBank = 0.00;
  //   let title = cardTitle || 'All Expenses';

  //   try {
  //     // 1. Fetch Department Limit (NEW LOGIC)
  //     const deptResponse = await departmentApi.getDepartmentById(departmentId, token);
  //     // Assuming the C# controller returns a property named 'Limit' or 'limit'
  //     fetchedDepartmentLimit = deptResponse.limit || deptResponse.Limit || 0.00; 

  //     // 2. Fetch Expenses (existing logic)
  //     const expenseResponse = await expenseApi.getMyExpensesWithAttachments(token);
  //     // console.log("expens res", expenseResponse);
      
  //     expenses = expenseResponse.expenses || [];
  //     attachments = expenseResponse.attachments || [];
  //     title = cardTitle || 'All Expenses';
      
  //     // 3. Fetch Monthly Balance
  //     const balanceResponse = await expenseApi.getMonthlyBalance(
  //       departmentId,
  //       currentYear,
  //       currentMonth,
  //       token
  //     );
  //     fetchedCashInHand = balanceResponse.cashInHand || 0.00;
  //     fetchedCashInBank = balanceResponse.cashInBank || 0.00;

  //   } catch (err) {
  //     console.error('Error fetching data:', err);
  //     // Show an error if a critical fetch (like department limit) fails
  //     if(fetchedDepartmentLimit === 0.00) {
  //       setSnackbarMessage('Error fetching department limit. Defaulting to 0.');
  //       setSnackbarSeverity('error');
  //       setSnackbarOpen(true);
  //     }
  //   } finally {
  //     // 4. Set states and calculate summary with fetched data
  //     setData(expenses);
  //     setAllData(expenses);
  //     setAttachments(attachments);
  //     setTotalCount(expenses.length);
  //     setMonthTitle(title);

  //     // Use the fetched limit for the summary calculation
  //     calculateAndSetSummary(expenses, fetchedDepartmentLimit, fetchedCashInHand, fetchedCashInBank);
  //     setLoading(false);
  //   }
  // }, [token, cardTitle, departmentId, currentYear, currentMonth]); 

  const fetchData = useCallback(async () => {
  if (!token || !departmentId) return;

  setLoading(true);

  try {
    let expenses = [];
    let attachments = [];
    let title = cardTitle || 'All Expenses';

   
    if (monthData && monthData.expenses) {
      console.log("Using monthData from summary");

      expenses = monthData.expenses || [];
      attachments = monthData.attachments || [];
      title = monthData.month || cardTitle;
      setUseInitialData(false);
    } else {

      const response = await expenseApi.getMyExpensesWithAttachments(token);

      const rawData = Array.isArray(response.data)
        ? response.data
        : Object.values(response.data || {});

      expenses = rawData;
      attachments = rawData.flatMap(e => e.attachments || []);
    }

    const normalizedAttachments = (attachments || []).map(file => ({
      fileName: file.file_name,
      filePath: file.file_path?.replace(/\\/g, '/'), // fix Windows path
      fileSize: file.file_size,
    }));

    // ✅ Department Limit
    const deptResponse = await departmentApi.getDepartmentById(departmentId, token);
    const fetchedDepartmentLimit =
      deptResponse.data?.limit_amount || 0;

    // ✅ Monthly Balance
    const balanceResponse = await expenseApi.getMonthlyBalance(
      departmentId,
      currentYear,
      currentMonth,
      token
    );

    const fetchedCashInHand = balanceResponse.data?.cash_in_hand || 0;
    const fetchedCashInBank = balanceResponse.data?.cash_in_bank || 0;

    // ✅ SET STATE
    setData(expenses);
    setAllData(expenses);
    setAttachments(normalizedAttachments);
    setTotalCount(expenses.length);
    setMonthTitle(title);

    calculateAndSetSummary(
      expenses,
      fetchedDepartmentLimit,
      fetchedCashInHand,
      fetchedCashInBank
    );

  } catch (err) {
    console.error("Error fetching data:", err);
  } finally {
    setLoading(false);
  }

}, [token, departmentId, monthData, cardTitle, currentMonth, currentYear]);
useEffect(() => {
  const fetchApprovers = async () => {
    if (!token || !departmentId) return;

    try {
      const currentUserId = user?.userId;

      const response = await expenseApi.getUsersByDepartmentId(
        departmentId,
        currentUserId,
        token
      );

      // ✅ normalize response
      const approverList = Array.isArray(response)
        ? response
        : response?.data || [];

      const normalizedApprovers = approverList.map((u) => ({
        userId: u.userId || u.user_id,
        userName: u.userName || u.user_name,
      }));

      setApprovers(normalizedApprovers);

    } catch (err) {
      console.error("Error fetching approvers:", err);
      setApprovers([]);
    }
  };

  fetchApprovers();
}, [token, departmentId, user]);

  useEffect(() => {
    fetchData(); 
  }, [fetchData, monthData, cardTitle, globalRefreshTrigger]);

  useEffect(() => {
    if (location.state?.openExpenseId && data.length > 0) {
      const targetId = parseInt(location.state.openExpenseId, 10);
      const idx = data.findIndex(e => e.expense_id === targetId);
      if (idx !== -1) {
        const targetPage = Math.floor(idx / rowsPerPage);
        setPage(targetPage);
      }
    }
  }, [location.state?.openExpenseId, data, rowsPerPage]);

  useEffect(() => {
    if (location.state?.openExpenseId && data.length > 0) {
      const targetId = parseInt(location.state.openExpenseId, 10);
      setTimeout(() => {
        const element = document.getElementById(`expense-row-${targetId}`);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 500);
    }
  }, [location.state?.openExpenseId, page, data]);


  const handleConfirmMonthlyBalance = async (hand, bank) => {
    try {
      await expenseApi.saveMonthlyBalance(
        departmentId,
        currentYear,
        currentMonth,
        hand,
        bank,
        token
      );

      setSnackbarMessage('Monthly balance distribution saved successfully!');
      setSnackbarSeverity('success');
      setSnackbarOpen(true);
      setOpenBalanceDialog(false);

      await fetchData();
    } catch (error) {
      console.error('API Error saving monthly balance:', error);
      setSnackbarMessage('Failed to save monthly balance. Please try again.');
      setSnackbarSeverity('error');
      setSnackbarOpen(true);
    }
  };
  // -------------------------------------------------------------------

  // --- Function to close Snackbar ---
  const handleSnackbarClose = (event, reason) => {
    if (reason === 'clickaway') {
      return;
    }
    setSnackbarOpen(false);
  };
  // ----------------------------------


  const handleOpenBalanceDialog = () => {
    setOpenBalanceDialog(true);
  };

  const handleSendSelected = async () => {
  if (!selectedApproverId) {
    setSnackbarMessage("Please select an approver");
    setSnackbarSeverity("error");
    setSnackbarOpen(true);
    return;
  }
  if (selectedExpenses.length === 0) {
  setSnackbarMessage("Please select at least one expense");
  setSnackbarSeverity("error");
  setSnackbarOpen(true);
  return;
}

  try {
    await expenseApi.sendExpensesForApproval({
      expenseIds: selectedExpenses,
      approverId: Number(selectedApproverId),
    }, token);

    setSnackbarMessage("Expenses sent successfully!");
    setSnackbarSeverity("success");
    setSnackbarOpen(true);

    setSelectedExpenses([]);
    setSelectedApproverId("");

    await fetchData(); // refresh table
  } catch (err) {
    console.error(err);
    setSnackbarMessage("Failed to send expenses");
    setSnackbarSeverity("error");
    setSnackbarOpen(true);
  }
};

  const handleRequestSort = (property) => {
    if (!property) return;
    const isAsc = orderBy === property && order === 'asc';
    setOrder(isAsc ? 'desc' : 'asc');
    setOrderBy(property);
  };

  //  Auto-filter (debounced)
  useEffect(() => {
    const handler = setTimeout(() => {
      const activeFilters = cleanFilters(filters);
      let filteredData = [...allData];
      Object.entries(activeFilters).forEach(([key, value]) => {
        if (value) {
          filteredData = filteredData.filter((item) =>
            String(item[key] || '').toLowerCase().includes(value.toLowerCase())
          );
        }
      });
      setData(filteredData);
      setTotalCount(filteredData.length);
    }, 300); // debounce 300ms
    return () => clearTimeout(handler);
  }, [filters, allData]);

  const handleFilterChange = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  const handleClearAll = () => {
    setFilters(initialFilters);
    setData(allData);
    setTotalCount(allData.length);
  };

  const handleCheckboxChange = (expenseId) => {
  setSelectedExpenses((prev) =>
    prev.includes(expenseId)
      ? prev.filter((id) => id !== expenseId)
      : [...prev, expenseId]
  );
};
  const handleChangePage = (_, newPage) => setPage(newPage);
  const handleChangeRowsPerPage = (e) => {
    setRowsPerPage(parseInt(e.target.value, 10));
    setPage(0);
  };

  // const handleOpenFile = (filePath) => {
  //   if (filePath) {
  //     const fullUrl = `${window.location.origin}${filePath}`;
  //     window.open(fullUrl, '_blank');
  //   }
  // };
  const handleOpenFile = (filePath) => {
  if (!filePath) return;

  // IMPORTANT: adjust this based on backend
  const baseUrl = "http://localhost:4000/"; // change if needed

  const fullUrl = baseUrl + filePath;

  console.log("Opening file:", fullUrl);

  window.open(fullUrl, '_blank');
};

 const handleDownloadAll = async () => {
  for (const file of attachments) {
    if (file.filePath) {
      try {
        const fullUrl = `http://localhost:4000/${file.filePath}`;
        const response = await fetch(fullUrl);
        const blob = await response.blob();
        const blobUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = file.fileName || 'attachment';
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
        await new Promise(resolve => setTimeout(resolve, 600));
      } catch (err) {
        console.error('Download failed for:', file.fileName, err);
      }
    }
  }
};

  // --- Card Data for Rendering (Now using dynamic summaryData) ---
  const cardData = [
    { title: "Department Limit", value: formatCurrency(summaryData.departmentLimit), icon: <LocalOfferIcon />, backgroundColor: "#10B981", textColor: "white" },
    { title: "Used Till Date", value: formatCurrency(summaryData.usedTillDate), icon: <CurrencyRupeeIcon />, backgroundColor: "#F59E0B", textColor: "white" },
    // { title: "Balance This Month", value: formatCurrency(summaryData.balance), icon: <BalanceIcon />, backgroundColor: "#EF4444", textColor: "white" },
    { title: "Cash In Hand", value: formatCurrency(summaryData.cashInHand), icon: <CurrencyRupeeIcon />, backgroundColor: "#3B82F6", textColor: "white" },
    { title: "Cash In Bank", value: formatCurrency(summaryData.cashInBank), icon: <AccountBalanceIcon />, backgroundColor: "#8B5CF6", textColor: "white" },
  ];

  return (
    <Box>
      {/* Top Actions */}
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, mb: 2 }}>
        <FormControl sx={{ minWidth: 250, mr: 2 }}>
  <InputLabel>Select Approver</InputLabel>
  <Select
    value={selectedApproverId}
    onChange={(e) => setSelectedApproverId(e.target.value)}
    label="Select Approver"
  >
    <MenuItem value="">
      <em>None</em>
    </MenuItem>

    {/* {approvers.map((approver) => (
      <MenuItem key={approver.user_id} value={approver.user_id}>
        {approver.user_name}
      </MenuItem>
    ))} */}
    {approvers.map((approver) => (
    <MenuItem key={approver.userId} value={approver.userId}>
      {approver.userName}
    </MenuItem>
    ))}
  </Select>
</FormControl>
        <Button
          variant="contained"
          onClick={onBackClick || (() => navigate(-1))}
          startIcon={<ArrowBackIcon />}
          sx={{
            bgcolor: '#00BFFF',
            '&:hover': { bgcolor: '#009ACD' },
            color: '#fff',
          }}
        >
          Back
        </Button>

      <Button
        variant="contained"
        color="success"
        disabled={selectedExpenses.length === 0}
        onClick={handleSendSelected}
      >
        Send Selected
      </Button>

        {/* --- NEW BUTTON: Set Monthly Balance --- */}
        {user?.role?.toLowerCase() === 'manager' && (
          <Button
            variant="contained"
            startIcon={<CurrencyRupeeIcon />}
            onClick={handleOpenBalanceDialog}
            sx={{
              bgcolor: '#4CAF50', // Green color for setting balance
              '&:hover': { bgcolor: '#388E3C' },
              color: '#fff',
            }}
          >
            Set monthly balance
          </Button>
        )}
        {/* -------------------------------------- */}

        <Button
          variant="contained"
          startIcon={<ClearAllIcon />}
          onClick={handleClearAll}
          sx={{
            bgcolor: '#00BFFF',
            '&:hover': { bgcolor: '#009ACD' },
            color: '#fff',
          }}
        >
          Clear All
        </Button>

        <CSVLink
          data={exportRows}
          headers={[
            { label: 'Expense ID', key: 'expenseId' },
            { label: 'Expense Date', key: 'expenseDate' },
            { label: 'Bill No.', key: 'billNo' },
            { label: 'Description', key: 'particulars' },
            { label: 'Amount', key: 'amount' },
            { label: 'Status', key: 'status' },
            { label: 'Category', key: 'categoryName' },
          ]}
          filename={exportFileName}
          target="_blank"
          style={{ textDecoration: 'none' }}
        >
          <Button
            variant="contained"
            startIcon={<DownloadIcon />}
            sx={{
              bgcolor: '#00BFFF',
              '&:hover': { bgcolor: '#009ACD' },
              color: '#fff',
            }}
          > 
            Export CSV
          </Button>
        </CSVLink>
      </Box>

      {/* Breadcrumbs */}
      <Box sx={{ mb: 2 }}>
        <Breadcrumbs aria-label="breadcrumb">
          <Link
            underline="hover"
            sx={{ display: 'flex', alignItems: 'center' }}
            color="inherit"
            href="#"
            onClick={onBackClick || (() => navigate('/'))}
          >
            Monthly Approval Summary
          </Link>
          <Typography color="text.primary">
            {monthTitle || cardTitle || 'Approval Pending List'}
          </Typography>
        </Breadcrumbs>
      </Box>

      {/* --- Summary Cards Grid --- */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {cardData.map((card, index) => (
          <Grid item xs={12} sm={6} md={2.4} key={index}>
            <DashboardCard {...card} />
          </Grid>
        ))}
      </Grid>
      {/* --- END: Summary Cards Grid --- */}

      {/* Table */}
      <Paper sx={{ width: '100%', overflow: 'hidden', borderRadius: 2, boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
        <TableContainer sx={{ maxHeight: 600 }}>
          <Table stickyHeader>
            <TableHead>
              <TableRow>
                  <TableCell sx={{ bgcolor: '#E0F2F7', fontWeight: 'bold' }}>
                    Select
                  </TableCell>
                {headCells.map((headCell) => (
                  <TableCell
                    key={headCell.id}
                    onClick={() => handleRequestSort(headCell.id)}
                    sx={{
                      bgcolor: '#E0F2F7',
                      fontWeight: 'bold',
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                      {headCell.label}
                      {orderBy === headCell.id && (
                        <Box component="span" sx={{ ml: 0.5 }}>
                          {order === 'desc' ? (
                            <ArrowDownwardIcon fontSize="small" />
                          ) : (
                            <ArrowUpwardIcon fontSize="small" />
                          )}
                        </Box>
                      )}
                    </Box>
                  </TableCell>
                ))}
              </TableRow>

              {/* ✅ Auto Filter Row */}
              <TableRow>
                  <TableCell /> 
                
                {headCells.map((headCell) => (
                  <TableCell key={`filter-${headCell.id}`} sx={{ p: 1 }}>
                    <TextField
                      variant="outlined"
                      size="small"
                      placeholder={`Search ${headCell.label}`}
                      value={filters[headCell.id]}
                      onChange={(e) => handleFilterChange(headCell.id, e.target.value)}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <SearchIcon fontSize="small" />
                          </InputAdornment>
                        ),
                      }}
                      sx={{
                        '.MuiOutlinedInput-root': {
                          borderRadius: '8px',
                          backgroundColor: '#FFFFFF',
                          '& fieldset': { borderColor: '#CBD5E1' },
                          '&:hover fieldset': { borderColor: '#94A3B8' },
                          '&.Mui-focused fieldset': { borderColor: '#3B82F6' },
                        },
                      }}
                    />
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>

            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={headCells.length} align="center">
                    <CircularProgress size={24} />
                    <Typography>Loading expenses...</Typography>
                  </TableCell>
                </TableRow>
              ) : data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={headCells.length} align="center">
                    <Typography>No expenses found for this month.</Typography>
                  </TableCell>
                </TableRow>
              ) : (
                data
                  .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                  .map((row) => {
                    const categoryName =
                      (row.category && row.category.category_name) ||
                      row.category_name ||
                      'N/A';

                    const isHighlighted = parseInt(location.state?.openExpenseId, 10) === row.expense_id;

                    return (
                      <TableRow 
                        hover 
                        key={row.expense_id}
                        id={`expense-row-${row.expense_id}`}
                        className={isHighlighted ? "highlight-pulse" : ""}
                      >
                          <TableCell>
                            {!row.is_submitted && (
                              <input
                                type="checkbox"
                                checked={selectedExpenses.includes(row.expense_id)}
                                onChange={() => handleCheckboxChange(row.expense_id)}
                              />
                            )}
                          </TableCell>
                        <TableCell>
                          {row.expense_date
                            ? formatDate(row.expense_date)
                            : 'N/A'}
                        </TableCell>
                        <TableCell>{row.bill_no}</TableCell>
                        <TableCell>{row.particulars}</TableCell>
                        <TableCell>{formatCurrency(row.amount)}</TableCell>
                        {/* <TableCell>{row.status}</TableCell> */}
                        <TableCell>
                          {row.is_submitted ? row.status : "Saved as Draft"}
                        </TableCell>
                        <TableCell>{categoryName}</TableCell>
                        {/* Rejection Reason — only shown when status is Rejected or correction requested */}
                        <TableCell sx={{ color: '#DC2626', fontStyle: row.rejection_reason || row.finance_rejection_reason ? 'normal' : 'italic' }}>
                          {row.status === 'Rejected' || row.workflow_status === 10
                            ? (row.rejection_reason || row.finance_rejection_reason || 'No reason provided')
                            : '—'}
                        </TableCell>
                        <TableCell>
                          {row.is_submitted ? (
                            <Button
                              size="small"
                              variant="outlined"
                              onClick={() => {
                                setTrackExpenseId(row.expense_id);
                                setTrackerOpen(true);
                              }}
                              sx={{
                                textTransform: 'none',
                                borderRadius: 1.5,
                                fontSize: 11,
                                py: 0.5,
                              }}
                            >
                              Track
                            </Button>
                          ) : (
                            '—'
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })
              )}
            </TableBody>
          </Table>
        </TableContainer>

        <TablePagination
          rowsPerPageOptions={[10, 25, 50]}
          component="div"
          count={totalCount}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={handleChangePage}
          onRowsPerPageChange={handleChangeRowsPerPage}
          labelDisplayedRows={({ from, to, count }) => `Showing ${from} to ${to} of ${count}`}
        />
      </Paper>
        <Box sx={{ mt: 2, display: 'flex', justifyContent: 'flex-end' }}>
           <Button
          variant="contained"
          startIcon={<AttachFileIcon />}
          onClick={() => setOpenAttachmentDialog(true)}
          sx={{
            bgcolor: '#00BFFF',
            '&:hover': { bgcolor: '#009ACD' },
            color: '#fff',
          }}
        >
          View Bills
        </Button>
              
      </Box>      
      {/* Single Attachment Dialog (All Attachments) */}
      <Dialog open={openAttachmentDialog} onClose={() => setOpenAttachmentDialog(false)} fullWidth maxWidth="sm">
        <DialogTitle>All Attachments</DialogTitle>
        <DialogContent dividers>
          {attachments.length > 0 ? (
            <List>
              {attachments.map((file, index) => (
                // <ListItem button key={index} onClick={() => handleOpenFile(file.filePath)}>
                //   <ListItemIcon>
                //     <AttachFileIcon />
                //   </ListItemIcon>
                //   <ListItemText
                //     primary={file.fileName}
                //     secondary={`${(file.fileSize / 1024).toFixed(2)} KB`}
                //   />
                // </ListItem>
              <ListItem
  button
  key={index}
  onClick={() => handleOpenFile(file.filePath)}
  sx={{ cursor: 'pointer' }}
>
  <ListItemIcon>
    <AttachFileIcon />
  </ListItemIcon>

  <ListItemText
    primary={file.fileName || "Unnamed File"}
    secondary={
      file.fileSize
        ? `${(file.fileSize / 1024).toFixed(2)} KB`
        : "Unknown size"
    }
  />

  <Button
    size="small"
    onClick={(e) => {
      e.stopPropagation();
      const baseUrl = "http://localhost:4000/";
      const link = document.createElement('a');
      link.href = baseUrl + file.filePath;
      link.download = file.fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }}
  >
    Download
  </Button>
</ListItem>
              
              ))}
            </List>
          ) : (
            <Typography>No attachments available.</Typography>
          )}
        </DialogContent>
        <DialogActions>
          <Button
            onClick={handleDownloadAll}
            startIcon={<DownloadIcon />}
            variant="contained"
            sx={{
              bgcolor: '#00BFFF',
              '&:hover': { bgcolor: '#009ACD' },
              color: '#fff',
            }}
          >
            Download All
          </Button>
          <Button onClick={() => setOpenAttachmentDialog(false)} variant="outlined" color="secondary">
            Close
          </Button>
        </DialogActions>
      </Dialog>
      
      <MonthlyBalanceDialog
        open={openBalanceDialog}
        onClose={() => setOpenBalanceDialog(false)}
        balance={summaryData.balance}
        initialCashInHand={summaryData.cashInHand}
        initialCashInBank={summaryData.cashInBank}
        onConfirm={handleConfirmMonthlyBalance}
      />

      <WorkflowTracker
        open={trackerOpen}
        onClose={() => setTrackerOpen(false)}
        expenseId={trackExpenseId}
      />

      {/* Snackbar for alerts */}
      <Snackbar
        open={snackbarOpen}
        autoHideDuration={6000}
        onClose={handleSnackbarClose}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
      >
        <Alert
          onClose={handleSnackbarClose}
          severity={snackbarSeverity}
          sx={{ width: '100%', fontSize: '1rem', fontWeight: 'bold', borderRadius: '8px' }}
        >
          {snackbarMessage}
        </Alert>
      </Snackbar>

    </Box>
  );
};

export default ApprovalTable;