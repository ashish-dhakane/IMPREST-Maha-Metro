  // Helper function to format currency as Indian Rupees (₹)
const formatCurrency = (amount) => {
  const numericAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
  }).format(numericAmount || 0);
};

import React, { useState, useEffect, useCallback } from 'react';
import { InputLabel, MenuItem, Select, Autocomplete, Checkbox, Tooltip, Chip, IconButton, Stack } from '@mui/material';
import {
  Box, Typography, Breadcrumbs, Link, Button,
  Paper, TableContainer, Table, TableHead, TableBody, TableRow, TableCell,
  TextField, InputAdornment, CircularProgress, Dialog, DialogTitle, DialogContent,
  DialogActions, List, ListItem, ListItemIcon, ListItemText, TablePagination, Grid, Card,
  DialogContentText, FormControl, FormHelperText,
  Snackbar, Alert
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
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import SendIcon from '@mui/icons-material/Send';
import { CSVLink } from 'react-csv';
// Card Icons
import LocalOfferIcon from '@mui/icons-material/LocalOffer';
import PriceCheckIcon from '@mui/icons-material/PriceCheck';
import BalanceIcon from '@mui/icons-material/Balance';
import MonetizationOnIcon from '@mui/icons-material/MonetizationOn';
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';

import { useAuth } from '../../contexts/AuthContext';
import { useLocation, useNavigate } from 'react-router-dom';
import expenseApi from '../../api/expenseApi';
import departmentApi from '../../api/departmentApi';
import WorkflowTracker from '../WorkflowTracker';
import { formatDate } from '../../utils/dateFormatter';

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
  { id: 'requestSentDate', label: 'Request Sent Date' },
  { id: 'billDate', label: 'Bill Date' },
  { id: 'billNo', label: 'Bill No.' },
  { id: 'particulars', label: 'Description' },
  { id: 'amount', label: 'Amount' },
  { id: 'status', label: 'Status' },
  { id: 'category', label: 'Category' },
  { id: 'attachments', label: 'Bills', sortable: false },
  { id: 'actions', label: 'Actions' },
];

const initialFilters = {
  requestSentDate: '',
  billDate: '',
  billNo: '',
  particulars: '',
  amount: '',
  status: '',
};

const ManagerApprovalTable = ({ onBackClick, cardTitle, initialMonthData, isApprovalView = false, onRequestsUpdated, isReadOnly = false }) => {

  const { token, user, globalRefreshTrigger } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const monthDataFromLocation = location.state?.monthData || null;
  const monthData = initialMonthData || monthDataFromLocation;

  const [data, setData] = useState([]);
  const [allData, setAllData] = useState([]);
  const [attachments, setAttachments] = useState([]);
  const [monthTitle, setMonthTitle] = useState('');
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [order, setOrder] = useState('desc');
  const [orderBy, setOrderBy] = useState('requestSentDate');
  const [filters, setFilters] = useState(initialFilters);
  const [openAttachmentDialog, setOpenAttachmentDialog] = useState(false);

  // --- STATE FOR LIMIT DIALOG ---
  const [openLimitDialog, setOpenLimitDialog] = useState(false);
  const [newLimitValue, setNewLimitValue] = useState(0);

  // --- STATE FOR BALANCE DIALOG ---
  const [openBalanceDialog, setOpenBalanceDialog] = useState(false);
  const [newCashBalances, setNewCashBalances] = useState({ hand: 0, bank: 0 });
  const [validationError, setValidationError] = useState('');

  // --- STATE FOR ALERTS (SNACKBAR) ---
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');
  const [snackbarSeverity, setSnackbarSeverity] = useState('success');

  const [approvers, setApprovers] = useState([]);
  const [selectedApprover, setSelectedApprover] = useState(null);

  // --- STATE FOR MULTI-SELECT ROWS ---
  const [selectedRows, setSelectedRows] = useState([]);

  // --- STATE FOR REJECTION DIALOG ---
  const [rejectionDialogOpen, setRejectionDialogOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [rejectionReasonError, setRejectionReasonError] = useState('');

  // --- STATE FOR WORKFLOW TRACKER ---
  const [trackerOpen, setTrackerOpen] = useState(false);
  const [trackExpenseId, setTrackExpenseId] = useState(null);

  // ── Single Attachment Inline Preview & Download ───────────
  const [singlePreviewOpen, setSinglePreviewOpen] = useState(false);
  const [previewAttachmentsList, setPreviewAttachmentsList] = useState([]);
  const [selectedPreviewAttachment, setSelectedPreviewAttachment] = useState(null);
  const [singleAttachLoading, setSingleAttachLoading] = useState(false);

  const handleViewSingleAttachment = async (att, expenseId) => {
    setSingleAttachLoading(true);
    setSinglePreviewOpen(true);
    setPreviewAttachmentsList([]);
    setSelectedPreviewAttachment(null);
    try {
      if (att) {
        const url = att.filePath?.startsWith("http")
          ? att.filePath
          : `http://localhost:4000/${att.filePath.replace(/\\/g, '/')}`;
        const item = { fileName: att.fileName || "File", url, contentType: att.contentType };
        setPreviewAttachmentsList([item]);
        setSelectedPreviewAttachment(item);
      } else if (expenseId) {
        const exp = await expenseApi.getExpenseWithAttachments(expenseId, token).catch(() => null);
        if (exp?.attachments) {
          const mapped = exp.attachments.map(a => ({
            fileName: a.fileName || a.file_name || "File",
            url: `http://localhost:4000/${(a.filePath || a.file_path).replace(/\\/g, '/')}`,
            contentType: a.contentType || a.content_type
          }));
          setPreviewAttachmentsList(mapped);
          if (mapped.length > 0) {
            setSelectedPreviewAttachment(mapped[0]);
          }
        }
      }
    } catch (err) {
      console.error("Single attachment load error:", err);
    } finally {
      setSingleAttachLoading(false);
    }
  };

  // --- Utility to get current period and department ID ---
  const getCurrentPeriod = (monthData) => {
    if (monthData && monthData.rawMonth && monthData.rawYear) {
      return { month: monthData.rawMonth, year: monthData.rawYear };
    }
    const now = new Date();
    return { month: now.getMonth() + 1, year: now.getFullYear() };
  };

  const period = getCurrentPeriod(monthData);
  const currentMonth = period.month;
  const currentYear = period.year;
  const departmentId = user?.departmentId;

  // --- Summary Data Initial State ---
  const [summaryData, setSummaryData] = useState({
    departmentLimit: 0.00,
    usedTillDate: 0.00,
    balance: 0.00,
    cashInHand: 0.00,
    cashInBank: 0.00,
  });

  const exportRows = (data || []).map((row) => ({
    expenseId: row.expenseId,
    userName: row.userName,
    requestSentDate: row.requestSentDate || row.expenseDate,
    billDate: row.billDate || row.expenseDate,
    billNo: row.billNo,
    particulars: row.particulars,
    amount: row.amount,
    status: row.status,
    categoryName:
      (row.category && row.category.categoryName) ||
      row.categoryName ||
      'N/A',
  }));

  const exportFileName = `manager-imprest-requests-${currentYear}-${currentMonth}.csv`;

  // --- Helper function to calculate and set summary data ---
  const calculateAndSetSummary = (expenses, departmentLimit, initialCashInHand, initialCashInBank) => {
    const totalAmount = expenses.reduce(
      (sum, exp) => sum + (parseFloat(exp.amount) || 0),
      0
    );
    const usedTillDate = parseFloat(totalAmount.toFixed(2));
    const balance = parseFloat((departmentLimit - usedTillDate).toFixed(2));

    setSummaryData(prev => ({
      ...prev,
      departmentLimit: departmentLimit,
      usedTillDate: usedTillDate,
      balance: balance,
      cashInHand: initialCashInHand !== undefined ? initialCashInHand : prev.cashInHand,
      cashInBank: initialCashInBank !== undefined ? initialCashInBank : prev.cashInBank,
    }));
  };

  const cleanFilters = (filters) =>
    Object.fromEntries(Object.entries(filters).filter(([_, v]) => v !== ''));

  const fetchData = useCallback(async () => {
    if (!token || !departmentId) {
      console.warn("Missing authentication token or department ID. Skipping data fetch.");
      setLoading(false);
      return;
    }
    setLoading(true);

    let expenses = [];
    let fetchedDepartmentLimit = 0.00;
    let fetchedCashInHand = 0.00;
    let fetchedCashInBank = 0.00;
    let title = cardTitle || 'All Expenses';

    try {
      // 1. Fetch Department Limit
     const deptResponse = await departmentApi.getDepartmentById(departmentId, token);
fetchedDepartmentLimit = 
  deptResponse?.limit_amount ||
  deptResponse?.limitAmount ||
  deptResponse?.limit ||
  deptResponse?.Limit ||
  deptResponse?.data?.limit_amount ||
  deptResponse?.data?.limit ||
  deptResponse?.data?.Limit ||
  0.00;

      // 2. Fetch expenses based on view type
      if (isApprovalView) {
        const freshExpenses = await expenseApi.getExpensesForwardedToMe(token);
        expenses = Array.isArray(freshExpenses) ? freshExpenses : [];
        title = cardTitle || 'Pending Approvals';
      } else if (initialMonthData && initialMonthData.expenses) {
        expenses = initialMonthData.expenses;
        title = cardTitle || `Expenses for ${initialMonthData.month}`;
      } else {
        const expenseResponse = await expenseApi.getDepartmentExpenses(
          token,
          currentMonth,
          currentYear,
          'Pending'
        );
        expenses = Array.isArray(expenseResponse) ? expenseResponse : [];
      }

      // 3. Fetch Monthly Balance
      const balanceResponse = await expenseApi.getMonthlyBalance(
        departmentId,
        currentYear,
        currentMonth,
        token
      );
      fetchedCashInHand = balanceResponse.cashInHand || 0.00;
      fetchedCashInBank = balanceResponse.cashInBank || 0.00;

    } catch (err) {
      console.error('Error fetching data:', err);
      setSnackbarMessage('Error loading data details.');
      setSnackbarSeverity('error');
      setSnackbarOpen(true);
    } finally {
      setData(expenses);
      setAllData(expenses);

      const allAttachments = [];
      expenses.forEach(exp => {
        if (exp.attachments && Array.isArray(exp.attachments)) {
          exp.attachments.forEach(att => {
            if (!allAttachments.some(a => a.attachmentId === att.attachmentId)) {
              allAttachments.push(att);
            }
          });
        }
      });
      setAttachments(allAttachments);

      setTotalCount(expenses.length);
      setMonthTitle(title);
      calculateAndSetSummary(expenses, fetchedDepartmentLimit, fetchedCashInHand, fetchedCashInBank);
      setLoading(false);
    }
  }, [token, cardTitle, departmentId, currentYear, currentMonth, isApprovalView]);

  useEffect(() => {
    fetchData();
  }, [fetchData, globalRefreshTrigger]);

  useEffect(() => {
    const fetchApprovers = async () => {
      try {
        const response = await expenseApi.getForwardList(token);
        if (Array.isArray(response)) {
          const processed = [];
          const seenRoles = new Set();

          for (const u of response) {
            if (u.roleId === 3) {
              if (!seenRoles.has(3)) {
                processed.push({ ...u, displayName: 'finance level 1' });
                seenRoles.add(3);
              }
            } else if (u.roleId === 4) {
              if (!seenRoles.has(4)) {
                processed.push({ ...u, displayName: 'finance level 2' });
                seenRoles.add(4);
              }
            } else if (u.roleId === 5) {
              if (!seenRoles.has(5)) {
                processed.push({ ...u, displayName: 'finance level 3' });
                seenRoles.add(5);
              }
            } else {
              processed.push({ ...u, displayName: u.roleName ? `${u.userName} (${u.roleName})` : u.userName });
            }
          }
          setApprovers(processed);
        } else {
          setApprovers([]);
        }
      } catch (error) {
        console.error("Error fetching forward list:", error);
      }
    };
    if (token) {
      fetchApprovers();
    }
  }, [token]);

  useEffect(() => {
    if (location.state?.openExpenseId && data.length > 0) {
      const targetId = parseInt(location.state.openExpenseId, 10);
      const index = data.findIndex(item => parseInt(item.expenseId, 10) === targetId);
      if (index !== -1) {
        const targetPage = Math.floor(index / rowsPerPage);
        setPage(targetPage);

        setTimeout(() => {
          const element = document.getElementById(`expense-row-${targetId}`);
          if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'center' });
            element.classList.add('highlight-pulse');
            setTimeout(() => {
              element.classList.remove('highlight-pulse');
            }, 3000);
          }
        }, 300);
      }
    }
  }, [location.state?.openExpenseId, data, rowsPerPage]);

  const handleForwardBulk = async () => {
    if (!selectedApprover) {
      setSnackbarMessage("Please select a manager to forward to.");
      setSnackbarSeverity("warning");
      setSnackbarOpen(true);
      return;
    }

    const expenseIds = data.map(item => item.expenseId);

    if (expenseIds.length === 0) {
      setSnackbarMessage("No expenses found to forward.");
      setSnackbarSeverity("error");
      setSnackbarOpen(true);
      return;
    }

    try {
      setLoading(true);
      const payload = {
        expenseIds: expenseIds,
        nextApproverId: selectedApprover.userId,
        actionType: "Forwarded",
        comments: `Forwarded for approval from ${cardTitle}`
      };

      await expenseApi.forwardBulkExpenses(payload, token);

      setSnackbarMessage(`Successfully forwarded ${expenseIds.length} expenses.`);
      setSnackbarSeverity("success");
      setSnackbarOpen(true);

      setTimeout(() => onBackClick(), 1500);
    } catch (error) {
      setSnackbarMessage("Failed to forward expenses. Please try again.");
      setSnackbarSeverity("error");
      setSnackbarOpen(true);
    } finally {
      setLoading(false);
    }
  };

  // --- MULTI-SELECT HANDLERS ---
  const handleSelectRow = (expenseId) => {
    setSelectedRows(prev =>
      prev.includes(expenseId) ? prev.filter(id => id !== expenseId) : [...prev, expenseId]
    );
  };

  const handleSelectAll = (event) => {
    if (event.target.checked) {
      const pageRows = data.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);
      const pageIds = pageRows.map(r => r.expenseId);
      setSelectedRows(prev => [...new Set([...prev, ...pageIds])]);
    } else {
      const pageRows = data.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);
      const pageIds = pageRows.map(r => r.expenseId);
      setSelectedRows(prev => prev.filter(id => !pageIds.includes(id)));
    }
  };

  // ✅ FIX: handleApproveSelected now properly declared as a function
  const handleApproveSelected = async () => {
    if (selectedRows.length === 0) {
      setSnackbarMessage("Please select at least one request to approve.");
      setSnackbarSeverity("warning");
      setSnackbarOpen(true);
      return;
    }

    // Always forward to Finance L1 (roleId === 3) automatically
    const financeL1 = approvers.find(u => u.roleId === 3);
    if (!financeL1) {
      setSnackbarMessage("Finance L1 user not found. Please contact admin.");
      setSnackbarSeverity("error");
      setSnackbarOpen(true);
      return;
    }

    try {
      setLoading(true);
      const payload = {
        expenseIds: selectedRows,
        nextApproverId: financeL1.userId,
        actionType: "Forwarded",
        comments: `Approved by Manager and forwarded to Finance L1`
      };
      await expenseApi.forwardBulkExpenses(payload, token);
      setSnackbarMessage(`Successfully approved and forwarded ${selectedRows.length} request(s) to Finance L1.`);
      setSnackbarSeverity("success");
      setSnackbarOpen(true);
      setSelectedRows([]);

      // Auto-remove approved/forwarded items from the table
      const remaining = allData.filter(r => !selectedRows.includes(r.expenseId));
      setAllData(remaining);
      setData(remaining);
      setTotalCount(remaining.length);
      if (onRequestsUpdated) onRequestsUpdated(remaining);
    } catch (error) {
      setSnackbarMessage("Failed to approve and forward requests. Please try again.");
      setSnackbarSeverity("error");
      setSnackbarOpen(true);
    } finally {
      setLoading(false);
    }
  };

  // --- REJECT SELECTED — opens dialog first to collect reason ---
  const handleRejectSelected = () => {
    if (selectedRows.length === 0) {
      setSnackbarMessage("Please select at least one request to reject.");
      setSnackbarSeverity("warning");
      setSnackbarOpen(true);
      return;
    }
    setRejectionReason('');
    setRejectionReasonError('');
    setRejectionDialogOpen(true);
  };

  const handleConfirmReject = async () => {
    if (!rejectionReason.trim()) {
      setRejectionReasonError('Please provide a rejection reason before submitting.');
      return;
    }
    try {
      setLoading(true);
      setRejectionDialogOpen(false);
      await expenseApi.rejectExpenses(selectedRows, token, rejectionReason.trim());
      //setSnackbarMessage(`Successfully rejected ${selectedRows.length} request(s). The user has been notified.`);
      setSnackbarSeverity("success");
      setSnackbarOpen(true);
      setSelectedRows([]);
      const remaining = allData.filter(r => !selectedRows.includes(r.expenseId));
      setAllData(remaining);
      setData(remaining);
      setTotalCount(remaining.length);
      if (onRequestsUpdated) onRequestsUpdated(remaining);
    } catch (error) {
      setSnackbarMessage("Failed to reject selected requests. Please try again.");
      setSnackbarSeverity("error");
      setSnackbarOpen(true);
    } finally {
      setLoading(false);
    }
  };

  // --- SEND/FORWARD SELECTED ---
  const handleSendSelected = async () => {
    if (selectedRows.length === 0) {
      setSnackbarMessage("Please select at least one request to send.");
      setSnackbarSeverity("warning");
      setSnackbarOpen(true);
      return;
    }
    if (!selectedApprover) {
      setSnackbarMessage("Please select a manager to forward to.");
      setSnackbarSeverity("warning");
      setSnackbarOpen(true);
      return;
    }
    try {
      setLoading(true);
      const payload = {
        expenseIds: selectedRows,
        nextApproverId: selectedApprover.userId,
        actionType: "Forwarded",
        comments: `Forwarded for approval from ${cardTitle}`
      };
      await expenseApi.forwardBulkExpenses(payload, token);
      setSnackbarMessage(`Successfully forwarded ${selectedRows.length} request(s).`);
      setSnackbarSeverity("success");
      setSnackbarOpen(true);
      setSelectedRows([]);
      const remaining = allData.filter(r => !selectedRows.includes(r.expenseId));
      setAllData(remaining);
      setData(remaining);
      setTotalCount(remaining.length);
      if (onRequestsUpdated) onRequestsUpdated(remaining);
    } catch (error) {
      setSnackbarMessage("Failed to send selected requests. Please try again.");
      setSnackbarSeverity("error");
      setSnackbarOpen(true);
    } finally {
      setLoading(false);
    }
  };

  const handleSetMonthlyBalance = async () => {
    const hand = parseFloat(newCashBalances.hand) || 0;
    const bank = parseFloat(newCashBalances.bank) || 0;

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

  const handleSaveLimit = async () => {
    try {
      setLoading(true);
      await departmentApi.updateDepartmentLimit(departmentId, parseFloat(newLimitValue) || 0, token);
      setSnackbarMessage('Department budget limit updated successfully!');
      setSnackbarSeverity('success');
      setSnackbarOpen(true);
      setOpenLimitDialog(false);
      await fetchData();
    } catch (err) {
      console.error(err);
      setSnackbarMessage('Failed to update budget limit.');
      setSnackbarSeverity('error');
      setSnackbarOpen(true);
    } finally {
      setLoading(false);
    }
  };

  const handleSnackbarClose = (event, reason) => {
    if (reason === 'clickaway') return;
    setSnackbarOpen(false);
  };

  const handleOpenBalanceDialog = () => {
    setNewCashBalances({
      hand: summaryData.cashInHand,
      bank: summaryData.cashInBank
    });
    setValidationError('');
    setOpenBalanceDialog(true);
  };

  const handleRequestSort = (property) => {
    if (!property) return;
    const isAsc = orderBy === property && order === 'asc';
    setOrder(isAsc ? 'desc' : 'asc');
    setOrderBy(property);
  };

  // Auto-filter (debounced)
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
    }, 300);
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

  const handleChangePage = (_, newPage) => setPage(newPage);
  const handleChangeRowsPerPage = (e) => {
    setRowsPerPage(parseInt(e.target.value, 10));
    setPage(0);
  };

  const handleOpenFile = (filePath) => {
    if (filePath) {
      const normalizedPath = filePath.replace(/\\/g, '/');
      const fullUrl = normalizedPath.startsWith('http') ? normalizedPath : `http://localhost:4000/${normalizedPath}`;
      window.open(fullUrl, '_blank');
    }
  };

const handleDownloadAll = async () => {
  for (const file of attachments) {
    if (file.filePath) {
      try {
        const normalizedPath = file.filePath.replace(/\\/g, '/');
        const fullUrl = normalizedPath.startsWith('http')
          ? normalizedPath
          : `http://localhost:4000/${normalizedPath}`;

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
  // --- Card Data for Rendering ---
  const cardData = [
    { title: "Department Limit", value: formatCurrency(summaryData.departmentLimit), icon: <LocalOfferIcon />, backgroundColor: "#10B981", textColor: "white" },
    { title: "Used Till Date", value: formatCurrency(summaryData.usedTillDate), icon: <CurrencyRupeeIcon />, backgroundColor: "#F59E0B", textColor: "white" },
    { title: "Cash In Hand", value: formatCurrency(summaryData.cashInHand), icon: <CurrencyRupeeIcon />, backgroundColor: "#3B82F6", textColor: "white" },
    { title: "Cash In Bank", value: formatCurrency(summaryData.cashInBank), icon: <AccountBalanceIcon />, backgroundColor: "#8B5CF6", textColor: "white" },
  ];

  return (
    <Box>
      {/* Top Actions */}
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, mb: 2 }}>
        <Button
          variant="contained"
          onClick={onBackClick || (() => navigate(-1))}
          startIcon={<ArrowBackIcon />}
          sx={{ bgcolor: '#00BFFF', '&:hover': { bgcolor: '#009ACD' }, color: '#fff' }}
        >
          Back
        </Button>

        <Button
          variant="contained"
          startIcon={<ClearAllIcon />}
          onClick={handleClearAll}
          sx={{ bgcolor: '#00BFFF', '&:hover': { bgcolor: '#009ACD' }, color: '#fff' }}
        >
          Clear All
        </Button>
        <Button
          variant="contained"
          startIcon={<CurrencyRupeeIcon />}
          onClick={handleOpenBalanceDialog}
          sx={{ bgcolor: '#4CAF50', '&:hover': { bgcolor: '#388E3C' }, color: '#fff' }}
        >
          Set monthly balance
        </Button>

        <CSVLink
          data={exportRows}
          headers={[
            { label: 'Expense ID', key: 'expenseId' },
            { label: 'User Name', key: 'userName' },
            { label: 'Request Sent Date', key: 'requestSentDate' },
            { label: 'Bill Date', key: 'billDate' },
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
            sx={{ bgcolor: '#00BFFF', '&:hover': { bgcolor: '#009ACD' }, color: '#fff' }}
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

      {/* Summary Cards Grid */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {cardData.map((card, index) => (
          <Grid item xs={12} sm={6} md={3} key={index}>
            <DashboardCard {...card} />
          </Grid>
        ))}
      </Grid>

      {/* Table */}
      <Paper sx={{ width: '100%', overflow: 'hidden', borderRadius: 2, boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
        <TableContainer sx={{ maxHeight: 600 }}>
          <Table stickyHeader>
            <TableHead>
              <TableRow>
               {!isReadOnly && (
  <TableCell padding="checkbox" sx={{ bgcolor: '#E0F2F7' }}>
    <Checkbox
      indeterminate={
        selectedRows.length > 0 &&
        selectedRows.length < data.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage).length
      }
      checked={
        data.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage).length > 0 &&
        data.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage).every(r => selectedRows.includes(r.expenseId))
      }
      onChange={handleSelectAll}
    />
  </TableCell>
)}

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

              {/* Auto Filter Row */}
              <TableRow>
                <TableCell padding="checkbox" sx={{ bgcolor: '#F8FAFC' }} />
                {headCells.map((headCell) => (
                  <TableCell key={`filter-${headCell.id}`} sx={{ p: 1 }}>
                    {headCell.id !== 'actions' && headCell.id !== 'attachments' ? (
                      <TextField
                        variant="outlined"
                        size="small"
                        placeholder={`Search ${headCell.label}`}
                        value={filters[headCell.id] || ''}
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
                    ) : null}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>

            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={headCells.length + 1} align="center">
                    <CircularProgress size={24} />
                    <Typography>Loading expenses...</Typography>
                  </TableCell>
                </TableRow>
              ) : data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={headCells.length + 1} align="center">
                    <Typography>No expenses found for this month.</Typography>
                  </TableCell>
                </TableRow>
              ) : (
                data
                  .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                  .map((row) => {
                    const categoryName =
                      (row.category && row.category.categoryName) ||
                      row.categoryName ||
                      'N/A';

                    return (
                      <TableRow
                        hover
                        key={row.expenseId}
                        id={`expense-row-${row.expenseId}`}
                        selected={selectedRows.includes(row.expenseId)}
                        sx={{
                          bgcolor: selectedRows.includes(row.expenseId) ? '#EDE9FE' : 'inherit',
                          '&.Mui-selected': { bgcolor: '#EDE9FE' },
                        }}
                      >
                        {!isReadOnly && (
  <TableCell padding="checkbox">
    <Checkbox
      checked={selectedRows.includes(row.expenseId)}
      onChange={() => handleSelectRow(row.expenseId)}
    />
  </TableCell>
)}
                        <TableCell>
                          {row.requestSentDate
                            ? formatDate(row.requestSentDate)
                            : row.expenseDate
                              ? formatDate(row.expenseDate)
                              : 'N/A'}
                        </TableCell>
                        <TableCell>
                          {row.billDate
                            ? formatDate(row.billDate)
                            : row.expenseDate
                              ? formatDate(row.expenseDate)
                              : 'N/A'}
                        </TableCell>
                        <TableCell>{row.billNo}</TableCell>
                        <TableCell>{row.particulars}</TableCell>
                        <TableCell>{formatCurrency(row.amount)}</TableCell>
                        <TableCell>{row.status}</TableCell>
                        <TableCell>{categoryName}</TableCell>
                        <TableCell>
                          {row.attachments && row.attachments.length > 0 ? (
                            <Stack direction="row" spacing={0.5} flexWrap="wrap">
                              {row.attachments.map((att, i) => (
                                <Tooltip key={i} title={att.fileName || 'View file'}>
                                  <IconButton
                                    size="small"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleViewSingleAttachment(att);
                                    }}
                                    sx={{ color: "#1e40af" }}
                                  >
                                    <AttachFileIcon fontSize="small" />
                                  </IconButton>
                                </Tooltip>
                              ))}
                            </Stack>
                          ) : (
                            row.hasAttachments ? (
                              <Chip
                                label="Files"
                                size="small"
                                icon={<AttachFileIcon />}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleViewSingleAttachment(null, row.expenseId);
                                }}
                                sx={{ cursor: 'pointer' }}
                              />
                            ) : "—"
                          )}
                        </TableCell>
                        <TableCell>
                          <Button
                            size="small"
                            variant="outlined"
                            onClick={(e) => {
                              e.stopPropagation();
                              setTrackExpenseId(row.expenseId);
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

      <Box sx={{ mt: 2, display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', alignItems: 'center', gap: 2 }}>

        {selectedRows.length > 0 && (
          <Chip
            label={`${selectedRows.length} selected`}
            color="primary"
            variant="outlined"
            onDelete={() => setSelectedRows([])}
          />
        )}

        {/* Approve Selected */}
{/* Approve & Reject — hidden in read-only (history) view */}
        {!isReadOnly && (
          <>
            <Tooltip title={selectedRows.length === 0 ? "Select requests to approve" : `Approve and send ${selectedRows.length} selected to Finance L1`}>
              <span>
                <Button
                  variant="contained"
                  startIcon={<CheckCircleIcon />}
                  onClick={handleApproveSelected}
                  disabled={loading || selectedRows.length === 0}
                  sx={{ bgcolor: '#22C55E', '&:hover': { bgcolor: '#16A34A' }, color: '#fff', fontWeight: 'bold' }}
                >
                  Approve → Finance L1
                </Button>
              </span>
            </Tooltip>

            <Tooltip title={selectedRows.length === 0 ? "Select requests to reject" : `Reject ${selectedRows.length} selected`}>
              <span>
                <Button
                  variant="contained"
                  startIcon={<CancelIcon />}
                  onClick={handleRejectSelected}
                  disabled={loading || selectedRows.length === 0}
                  sx={{ bgcolor: '#EF4444', '&:hover': { bgcolor: '#DC2626' }, color: '#fff', fontWeight: 'bold' }}
                >
                  Reject
                </Button>
              </span>
            </Tooltip>
          </>
        )}

        <Button
          variant="contained"
          startIcon={<AttachFileIcon />}
          onClick={() => setOpenAttachmentDialog(true)}
          sx={{ bgcolor: '#00BFFF', '&:hover': { bgcolor: '#009ACD' }, color: '#fff' }}
        >
          View Bills
        </Button>
      </Box>

      {/* All Attachments Dialog */}
      <Dialog open={openAttachmentDialog} onClose={() => setOpenAttachmentDialog(false)} fullWidth maxWidth="sm">
        <DialogTitle>All Attachments</DialogTitle>
        <DialogContent dividers>
          {attachments.length > 0 ? (
            <List>
              {attachments.map((file, index) => (
                <ListItem button key={index} onClick={() => handleOpenFile(file.filePath)}>
                  <ListItemIcon>
                    <AttachFileIcon />
                  </ListItemIcon>
                  <ListItemText
                    primary={file.fileName}
                    secondary={`${(file.fileSize / 1024).toFixed(2)} KB`}
                  />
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
            sx={{ bgcolor: '#00BFFF', '&:hover': { bgcolor: '#009ACD' }, color: '#fff' }}
          >
            Download All
          </Button>
          <Button onClick={() => setOpenAttachmentDialog(false)} variant="outlined" color="secondary">
            Close
          </Button>
        </DialogActions>
      </Dialog>

      {/* Set Monthly Balance Dialog */}
      <Dialog open={openBalanceDialog} onClose={() => setOpenBalanceDialog(false)} fullWidth maxWidth="xs">
        <DialogTitle sx={{ textAlign: 'center', bgcolor: '#E0F2F7', color: '#1E293B' }}>
          Set Monthly Balance Breakdown
        </DialogTitle>
        <DialogContent dividers>
          <FormControl fullWidth margin="normal" error={!!validationError}>
            <TextField
              label="New Cash In Hand"
              type="number"
              value={newCashBalances.hand}
              onChange={(e) => setNewCashBalances({ ...newCashBalances, hand: parseFloat(e.target.value) || 0 })}
              fullWidth
              InputProps={{ startAdornment: <InputAdornment position="start"><CurrencyRupeeIcon /></InputAdornment> }}
              variant="outlined"
              size="small"
            />
          </FormControl>

          <FormControl fullWidth margin="normal" error={!!validationError}>
            <TextField
              label="New Cash In Bank"
              type="number"
              value={newCashBalances.bank}
              onChange={(e) => setNewCashBalances({ ...newCashBalances, bank: parseFloat(e.target.value) || 0 })}
              fullWidth
              InputProps={{ startAdornment: <InputAdornment position="start"><AccountBalanceIcon /></InputAdornment> }}
              variant="outlined"
              size="small"
            />
            {validationError && (
              <FormHelperText sx={{ display: 'flex', alignItems: 'center', mt: 1 }}>
                <WarningIcon color="error" fontSize="small" sx={{ mr: 0.5 }} />
                {validationError}
              </FormHelperText>
            )}
          </FormControl>

          <Box sx={{ mt: 2, p: 1, border: '1px dashed #CBD5E1', borderRadius: 1 }}>
            <Typography variant="body2" color="text.secondary">
              Total Entered: {formatCurrency((parseFloat(newCashBalances.hand) || 0) + (parseFloat(newCashBalances.bank) || 0))}
            </Typography>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenBalanceDialog(false)} color="secondary" variant="outlined">
            Cancel
          </Button>
          <Button
            onClick={handleSetMonthlyBalance}
            color="primary"
            variant="contained"
            startIcon={<CurrencyRupeeIcon />}
          >
            Confirm & Save
          </Button>
        </DialogActions>
      </Dialog>

      {/* Rejection Reason Dialog */}
      <Dialog open={rejectionDialogOpen} onClose={() => setRejectionDialogOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle sx={{ bgcolor: '#FEF2F2', color: '#DC2626', fontWeight: 'bold' }}>
          Reject Request — Reason Required
        </DialogTitle>
        <DialogContent dividers>
          <DialogContentText sx={{ mb: 2 }}>
            You are rejecting <strong>{selectedRows.length}</strong> request(s).
            The reason will be sent to the user as a notification and shown in their request history.
          </DialogContentText>
          <TextField
            autoFocus
            label="Rejection Reason *"
            multiline
            rows={4}
            fullWidth
            value={rejectionReason}
            onChange={(e) => { setRejectionReason(e.target.value); setRejectionReasonError(''); }}
            error={!!rejectionReasonError}
            helperText={rejectionReasonError}
            placeholder="e.g. Missing bill attachments, incorrect amount, duplicate entry..."
            variant="outlined"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRejectionDialogOpen(false)} variant="outlined" color="inherit">
            Cancel
          </Button>
          <Button
            onClick={handleConfirmReject}
            variant="contained"
            color="error"
            startIcon={<CancelIcon />}
          >
            Confirm Reject
          </Button>
        </DialogActions>
      </Dialog>

      {/* Set Department Budget Limit Dialog */}
      <Dialog open={openLimitDialog} onClose={() => setOpenLimitDialog(false)} fullWidth maxWidth="xs">
        <DialogTitle sx={{ textAlign: 'center', bgcolor: '#E0F2F7', color: '#1E293B', fontWeight: 'bold' }}>
          Set Department Budget Limit
        </DialogTitle>
        <DialogContent dividers>
          <DialogContentText sx={{ mb: 2, textAlign: 'center' }}>
            Enter the monthly budget limit for your department. Claims exceeding this limit will trigger a warning alert for users but can still be submitted and approved.
          </DialogContentText>
          <TextField
            autoFocus
            label="Budget Limit Amount"
            type="number"
            fullWidth
            value={newLimitValue}
            onChange={(e) => setNewLimitValue(parseFloat(e.target.value) || 0)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <CurrencyRupeeIcon />
                </InputAdornment>
              ),
            }}
            variant="outlined"
            size="small"
            sx={{ mt: 1 }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenLimitDialog(false)} color="secondary" variant="outlined">
            Cancel
          </Button>
          <Button
            onClick={handleSaveLimit}
            color="primary"
            variant="contained"
            disabled={loading}
          >
            {loading ? <CircularProgress size={24} /> : 'Save Limit'}
          </Button>
        </DialogActions>
      </Dialog>

      <WorkflowTracker
        open={trackerOpen}
        onClose={() => setTrackerOpen(false)}
        expenseId={trackExpenseId}
      />

      {/* Single Attachment Preview Dialog */}
      <Dialog
  open={singlePreviewOpen}
  onClose={() => setSinglePreviewOpen(false)}
  fullScreen
  PaperProps={{ sx: { bgcolor: 'rgba(0,0,0,0.92)', display: 'flex', flexDirection: 'column' } }}
>
  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', px: 3, py: 1.5 }}>
    <Typography variant="h6" sx={{ color: 'white', fontWeight: 'bold' }}>
      {selectedPreviewAttachment?.fileName}
    </Typography>
    <Box sx={{ display: 'flex', gap: 1 }}>
      {selectedPreviewAttachment && (
        <Button
          variant="contained"
          color="primary"
          size="small"
          startIcon={<DownloadIcon />}
          href={selectedPreviewAttachment.url}
          download={selectedPreviewAttachment.fileName}
          target="_blank"
          rel="noopener"
          sx={{ textTransform: 'none', fontWeight: 'bold' }}
        >
          Download
        </Button>
      )}
      <Button
        onClick={() => setSinglePreviewOpen(false)}
        variant="outlined"
        size="small"
        sx={{ color: 'white', borderColor: 'white' }}
      >
        Close
      </Button>
    </Box>
  </Box>

  <Box sx={{ flexGrow: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', p: 2, overflow: 'hidden' }}>
    {singleAttachLoading ? (
      <CircularProgress sx={{ color: 'white' }} />
    ) : !selectedPreviewAttachment ? (
      <Typography color="white">No attachment available.</Typography>
    ) : /\.(png|jpg|jpeg|gif|webp)$/i.test(selectedPreviewAttachment.fileName) || (selectedPreviewAttachment.contentType && selectedPreviewAttachment.contentType.startsWith('image/')) ? (
      <Box
        component="img"
        src={selectedPreviewAttachment.url}
        alt={selectedPreviewAttachment.fileName}
        sx={{ maxWidth: '100%', maxHeight: 'calc(100vh - 80px)', objectFit: 'contain', borderRadius: 2, boxShadow: '0 0 40px rgba(255,255,255,0.1)' }}
      />
    ) : selectedPreviewAttachment.fileName.toLowerCase().endsWith('.pdf') || selectedPreviewAttachment.contentType === 'application/pdf' ? (
      <Box
        component="iframe"
        src={selectedPreviewAttachment.url}
        title={selectedPreviewAttachment.fileName}
        sx={{ width: '100%', height: 'calc(100vh - 80px)', border: 'none', borderRadius: 1 }}
      />
    ) : (
      <Box sx={{ textAlign: 'center' }}>
        <AttachFileIcon sx={{ fontSize: 64, color: 'white', mb: 2 }} />
        <Typography color="white" mb={2}>Preview not available for this file type.</Typography>
        <Button variant="contained" href={selectedPreviewAttachment.url} target="_blank" rel="noopener">
          Open File
        </Button>
      </Box>
    )}
  </Box>
</Dialog>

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

export default ManagerApprovalTable;