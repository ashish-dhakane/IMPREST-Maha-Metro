import React, { useEffect, useMemo, useState } from "react";
import {
  AppBar, Toolbar, IconButton, Typography,
  Box, CssBaseline, useMediaQuery, Button, Modal, Paper,
  FormControl, InputLabel, Select, MenuItem,
  Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Chip, CircularProgress, Snackbar, Alert,
  TextField, Grid, Card, CardContent, Link, List, ListItem, ListItemText, Stack
} from "@mui/material";
import MenuIcon from "@mui/icons-material/Menu";
import LogoutIcon from "@mui/icons-material/Logout";
import { useNavigate } from "react-router-dom";
import ArrowBackIcon from "@mui/icons-material/ArrowBack"; 
import { useParams } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import expenseApi from "../api/expenseApi";
import departmentApi from "../api/departmentApi";
import { formatDate, formatDateTime } from "../utils/dateFormatter";
import CalendarMonthIcon from "@mui/icons-material/CalendarMonth";
import AccountBalanceWalletIcon from "@mui/icons-material/AccountBalanceWallet";
import CurrencyRupeeIcon from "@mui/icons-material/CurrencyRupee";
import BalanceIcon from "@mui/icons-material/Balance";
import CloseIcon from '@mui/icons-material/Close'; 
import ForwardIcon from "@mui/icons-material/Forward";
import VisibilityIcon from '@mui/icons-material/Visibility';
import MonetizationOnIcon from "@mui/icons-material/MonetizationOn";
import AccountBalanceIcon from "@mui/icons-material/AccountBalance";
import EditIcon from '@mui/icons-material/Edit';
import DownloadIcon from "@mui/icons-material/Download";
import ExpenseForm from "../components/ExpenseForm"; // Make sure this path is correct

const StatCard = ({ title, value, icon, color }) => (
  <Card
    sx={{
      display: "flex",
      alignItems: "center",
      background: color.bg,
      color: color.text,
      px: 2,
      py: 1.5,
      borderRadius: 2,
      boxShadow: 3,
      height: "100%",
    }}
  >
    <Box sx={{ mr: 2 }}>{icon}</Box>
    <CardContent sx={{ p: 0 }}>
      <Typography variant="body2">{title}</Typography>
      <Typography variant="h5" fontWeight="bold">
        {value}
      </Typography>
    </CardContent>
  </Card>
);


const formatCurrency = (n) =>
  isNaN(n) ? "₹0.00" : `₹${Number(n).toFixed(2)}`;
  
// Function to remove the GUID from the file name
const cleanFileName = (fileName) => {
  const parts = fileName.split('_');
  if (parts.length > 1) {
    // Rejoin the parts after the first one (which is the GUID)
    return parts.slice(1).join('_');
  }
  return fileName;
};
// Data for Month/Year Selectors
const months = [
    { value: 1, label: "January" }, { value: 2, label: "February" }, { value: 3, label: "March" },
    { value: 4, label: "April" },   { value: 5, label: "May" },      { value: 6, label: "June" },
    { value: 7, label: "July" },    { value: 8, label: "August" },   { value: 9, label: "September" },
    { value: 10, label: "October" },{ value: 11, label: "November" },{ value: 12, label: "December" },
];
const now = new Date();
const years = Array.from({ length: 6 }, (_, i) => now.getFullYear() - i);



const ManagerDashboard = () => {
  const { token, logoutUser, user,triggerGlobalRefresh  } = useAuth();
  const navigate = useNavigate();
  const isDesktop = useMediaQuery("(min-width:600px)");
  const { urlYear, urlMonth } = useParams();

  // raw data
  const [allExpenses, setAllExpenses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  // dept meta
  const [deptLimitRaw, setDeptLimitRaw] = useState(0);
  const [departmentName, setDepartmentName] = useState("N/A");
const [reportMonth, setReportMonth] = useState(now.getMonth() + 1); 
  // cards
  const [thisMonthExpenses, setThisMonthExpenses] = useState("₹N/A");
  const [departmentLimit, setDepartmentLimit] = useState("₹N/A");
  const [usedTillDate, setUsedTillDate] = useState("₹N/A");
  const [balance, setBalance] = useState("₹N/A");
  const [balanceRaw, setBalanceRaw] = useState(0); 
  

  // ui/filter
  
  // const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1);
  // const [selectedYear, setSelectedYear] = useState(now.getFullYear());
    const initialMonth = urlMonth ? parseInt(urlMonth, 10) : now.getMonth() + 1;
  const initialYear = urlYear ? parseInt(urlYear, 10) : now.getFullYear();
  
  const [selectedStatus, setSelectedStatus] = useState("All"); // default “All”
  const [refreshKey, setRefreshKey] = useState(0);

  //   const initialMonth = urlMonth ? parseInt(urlMonth, 10) : now.getMonth() + 1;
  // const initialYear = urlYear ? parseInt(urlYear, 10) : now.getFullYear();
  // const now = new Date();
  //  MODIFIED: Initialize state using URL params
  const [selectedMonth, setSelectedMonth] = useState(initialMonth);
  const [selectedYear, setSelectedYear] = useState(initialYear);
  
  const [cashInHand, setCashInHand] = useState(0);
  const [cashInBank, setCashInBank] = useState(0);

  // modal for approve/reject
  const [isRemarksModalOpen, setIsRemarksModalOpen] = useState(false);
  const [currentExpenseId, setCurrentExpenseId] = useState(null);
  const [currentStatusAction, setCurrentStatusAction] = useState("");
  const [remarks, setRemarks] = useState("");

  // snackbar
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState("");
  const [snackbarSeverity, setSnackbarSeverity] = useState("success");
  const handleSnackbarClose = () => setSnackbarOpen(false);
  
  // View Modal
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [previewExpense, setPreviewExpense] = useState(null);
  const [previewAttachments, setPreviewAttachments] = useState([]);
  const [previewRemarkHistory, setPreviewRemarkHistory] = useState([]);

  // **NEW**: State for Edit Modal
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [expenseToEdit, setExpenseToEdit] = useState(null);

  const [forwardRemarks, setForwardRemarks] = useState("");
  const [isBulkRejectModalOpen, setIsBulkRejectModalOpen] = useState(false);
  const [bulkRejectRemarks, setBulkRejectRemarks] = useState("");
  const [isForwardModalOpen, setIsForwardModalOpen] = useState(false);

  useEffect(() => {
    console.log("ManagerDashboard mounted or URL params changed",urlMonth,urlYear);
    const newMonth = urlMonth ? parseInt(urlMonth, 10) : null;
    const newYear = urlYear ? parseInt(urlYear, 10) : null;
    console.log("URL Params changed:", { newMonth, newYear });  
    // Check if the URL month is different from the current state and update
    if (newMonth && newMonth !== selectedMonth) {
        setSelectedMonth(newMonth);
    }
    // Check if the URL year is different from the current state and update
    if (newYear && newYear !== selectedYear) {
        setSelectedYear(newYear);
    }

  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlMonth, urlYear]); 
  
  // Polling to refresh data every 5-10 seconds
useEffect(() => {
  const interval = setInterval(() => {
    setRefreshKey((k) => k + 1); // triggers your existing expenses fetch
  },  2 * 60 * 1000); // every 2 minutes

  return () => clearInterval(interval);
}, []);

 useEffect(() => {
  const fetchMonthlyCashBalance = async () => {
      const deptId = user?.departmentId;
      // *** CHANGE 1: Use selectedMonth from the filter dropdown ***
      const month = selectedMonth; 
      const year = selectedYear;

      // Only proceed if we have token, department, and a selected month/year
      if (!token || !deptId || !month || month === 0 || !year) {
        setCashInHand(0);
        setCashInBank(0);
        return;
      }

      try {
        // --- PROPER API CALL ---
        const data = await expenseApi.getMonthlyBalance(deptId, year, month, token);
        
        // Assuming the API returns an object like { cashInHand: amount, cashInBank: amount }
        setCashInHand(Number(data?.cashInHand) || 0);
        setCashInBank(Number(data?.cashInBank) || 0);
        // -----------------------
      } catch (e) {
        console.error(`Error fetching cash balances for ${month}/${year}:`, e);
        // Set to 0 and show error notification on failure
        setCashInHand(0);
        setCashInBank(0);
        // This is a custom helper function assumed to be present
        // If not present, replace with a standard state update
        // showSnackbar(`Failed to load cash balance data for ${month}/${year}.`, "error"); 
      }
    };
    fetchMonthlyCashBalance();
    // *** CHANGE 2: Add selectedMonth and selectedYear to the dependency array ***
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, user?.departmentId, selectedMonth, selectedYear]);

  // useEffect(() => {
  //   const newMonth = urlMonth ? parseInt(urlMonth, 10) : null;
  //   const newYear = urlYear ? parseInt(urlYear, 10) : null;

  //   // Only update if URL param is present and different from current state
  //   if (newMonth && newMonth !== selectedMonth) {
  //       setSelectedMonth(newMonth);
  //   }
  //   if (newYear && newYear !== selectedYear) {
  //       setSelectedYear(newYear);
  //   }
  // // This hook should run whenever the URL parameters change
  // // eslint-disable-next-line react-hooks/exhaustive-deps
  // }, [urlMonth, urlYear]); 
  
  const handlePreview = async (expense) => {
    setPreviewExpense(expense);
    setIsPreviewModalOpen(true);
    // Fetch attachments when preview is clicked
    try {
        const expenseWithAttachments = await expenseApi.getExpenseWithAttachments(expense.expenseId, token);
        const fetchedAttachments = [];
        setPreviewRemarkHistory(expenseWithAttachments || []);
        for (const attachment of expenseWithAttachments.attachments) {
            const blob = await expenseApi.getAttachment(attachment.filePath, token);
            const url = URL.createObjectURL(blob);
            fetchedAttachments.push({
                fileName: attachment.fileName,
                url: url
            });
        }
        setPreviewAttachments(fetchedAttachments);
    } catch (e) {
        console.error("Error fetching attachments:", e);
        setSnackbarMessage("Failed to load attachments.");
        setSnackbarSeverity("error");
        setSnackbarOpen(true);
    }
  };
  
  const handlePreviewClose = () => {
    // Cleanup temporary URLs
    previewAttachments.forEach(att => URL.revokeObjectURL(att.url));
    setPreviewAttachments([]);
    setPreviewExpense(null);
    setIsPreviewModalOpen(false);
  };
  
  // **MODIFIED**: handleEdit function to open modal with full expense details
  const handleEdit = async (expense) => {
    try {

      const fullExpenseDetails = await expenseApi.getExpenseWithAttachments(expense.expenseId, token);
      setExpenseToEdit(fullExpenseDetails);
      setIsEditModalOpen(true);
    } catch (error) {
      console.error("Error fetching full expense details for edit:", error);
      setSnackbarMessage("Failed to load expense details for editing.");
      setSnackbarSeverity("error");
      setSnackbarOpen(true);
    }
  };

  // **NEW**: Success handler for the edit form
  const handleEditSuccess = () => {
    setIsEditModalOpen(false);
    setExpenseToEdit(null);
    setRefreshKey((k) => k + 1); // Trigger data refresh
    setSnackbarMessage("Expense updated successfully!");
    setSnackbarSeverity("success");
    setSnackbarOpen(true);
  };

  const months = [
    { value: 1, label: "January" }, { value: 2, label: "February" }, { value: 3, label: "March" },
    { value: 4, label: "April" },   { value: 5, label: "May" },      { value: 6, label: "June" },
    { value: 7, label: "July" },    { value: 8, label: "August" },   { value: 9, label: "September" },
    { value: 10, label: "October" },{ value: 11, label: "November" },{ value: 12, label: "December" },
  ];
  const years = Array.from({ length: 6 }, (_, i) => now.getFullYear() - i);

  const statuses = [
    { value: "All", label: "All" },
    { value: "Pending", label: "Pending" },               // 2
    { value: "Pending with Finance", label: "Pending with Finance" }, // 3
    { value: "Approved", label: "Approved" },             // 4
    { value: "Rejected", label: "Rejected" },             // 5
  ];

  

  // ---- Fetch department name + limit (once) ----
  useEffect(() => {
    const fetchDept = async () => {
      if (!token || !user?.departmentId) return;
      try {
        const dept = await departmentApi.getDepartmentById(user.departmentId, token);
        const limit = Number(dept?.limit) || 0;
        setDeptLimitRaw(limit);
        setDepartmentLimit(formatCurrency(limit));
        setDepartmentName(dept?.name || dept?.departmentName || "N/A");
      } catch (e) {
        console.error("Error fetching department:", e);
        setDeptLimitRaw(0);
        setDepartmentLimit("₹N/A");
        setDepartmentName("N/A");
      }
    };
    fetchDept();
  }, [token, user?.departmentId]);

  // ---- Fetch expenses for selected month & year ----
  useEffect(() => {
    const fetchExpenses = async () => {
      if (!token) return;
      setIsLoading(true);
      setError("");
      try {
        const data = await expenseApi.getDepartmentExpenses(
          token,
          selectedMonth,
          selectedYear,
          "All"
        );

        // newest first: prefer createdAt, fallback to expenseDate
        const sorted = [...data].sort((a, b) => {
          const A = a.createdAt || a.expenseDate;
          const B = b.createdAt || b.expenseDate;
          return new Date(B) - new Date(A);
        });

        setAllExpenses(sorted);

        // cards: ALWAYS from all department expenses for this month, excluding status=1
        const forCards = sorted.filter((e) => [2, 3, 4, 5].includes(e.workflowStatus));
        const total = forCards.reduce((sum, e) => sum + parseFloat(e.amount || 0), 0);
        const currentBalance = (deptLimitRaw || 0) - total;
        
        setThisMonthExpenses(formatCurrency(total));
        setUsedTillDate(formatCurrency(total));
        setBalance(formatCurrency(currentBalance));
        setBalanceRaw(currentBalance); // **MODIFIED**: Set raw balance
      } catch (e) {
        console.error("Error fetching expenses:", e);
        setError("Failed to load department expenses.");
      } finally {
        setIsLoading(false);
      }
    };
    fetchExpenses();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, selectedMonth, selectedYear, refreshKey, deptLimitRaw]);

  // ---- Visible rows (table) from selectedStatus ----
  const filteredExpenses = useMemo(() => {
    let list = allExpenses.filter((e) => [2, 3, 4, 5, 7].includes(e.workflowStatus));
    if (selectedStatus === "Pending") list = list.filter((e) => e.workflowStatus === 2);
    else if (selectedStatus === "Pending with Finance") list = list.filter((e) => e.workflowStatus === 3);
    else if (selectedStatus === "Approved") list = list.filter((e) => e.workflowStatus === 4);
    // else if (selectedStatus === "Rejected") list = list.filter((e) => e.workflowStatus === 5);
     else if (selectedStatus === "Rejected") list = list.filter((e) => e.workflowStatus === 5 || e.workflowStatus === 7);
    // "All" keeps as is
    return list;
  }, [allExpenses, selectedStatus]);

  // ---- Forward all (only WS=2) ----
  // const handleForwardAllToFinance = async () => {
  //   if (!token) return;

  //   const ids = filteredExpenses
  //     .filter((e) => e.workflowStatus === 2)
  //     .map((e) => e.expenseId);

  //   if (ids.length === 0) {
  //     setSnackbarMessage("No expenses eligible to forward.");
  //     setSnackbarSeverity("info");
  //     setSnackbarOpen(true);
  //     return;
  //   }

  //   try {
  //       setIsForwardModalOpen(false);
  //     // Pass the numerical status (3 for "Finance") as the second argument
  //     await expenseApi.updateWorkflowStatusSelectedManager(ids, 3, token);
  //     setSnackbarMessage(`Forwarded ${ids.length} expense(s) to Finance.`);
  //     setSnackbarSeverity("success");
  //     setSnackbarOpen(true);
  //     setRefreshKey((k) => k + 1);
  //   } catch (err) {
  //     console.error("Error forwarding to finance:", err);
  //     setSnackbarMessage("Failed to forward expenses.");
  //     setSnackbarSeverity("error");
  //     setSnackbarOpen(true);
  //   }
  // };

    const handleForwardAllToFinance = async () => {
    if (!token) return;

    const idsToForward = filteredExpenses
      .filter((e) => e.workflowStatus === 2)
      .map((e) => e.expenseId);

    if (idsToForward.length === 0) {
      setSnackbarMessage("No expenses eligible to forward.");
      setSnackbarSeverity("info");
      setSnackbarOpen(true);
      return;
    }

    try {
      // Use Promise.all to send all requests concurrently with the remarks
      await Promise.all(
        idsToForward.map(id =>
          expenseApi.updateExpenseWorkflow(id, 3, token, forwardRemarks)
        )
      );

      setSnackbarMessage(`Forwarded ${idsToForward.length} expense(s) to Finance successfully.`);
      setSnackbarSeverity("success");
      setSnackbarOpen(true);

      // Close modal, reset state, and refresh data
      setIsForwardModalOpen(false);
      setForwardRemarks("");
      setRefreshKey((k) => k + 1);
      triggerGlobalRefresh();
      
    } catch (err) {
      console.error("Bulk forward error:", err);
      const msg = err?.response?.data?.message || "Failed to forward one or more expenses.";
      setSnackbarMessage(msg);
      setSnackbarSeverity("error");
      setSnackbarOpen(true);
    }
  };

  // ---- Approve / Reject single (manager: 2 -> 3 or 2 -> 5) ----
  const handleStatusUpdate = async () => {
    if (!token || !currentExpenseId) return;
    try {
      let newWs = null;
      if (currentStatusAction === "Approve") newWs = 3; // forward to finance
      else if (currentStatusAction === "Send for Correction") newWs = 7;

      await expenseApi.updateExpenseWorkflow(currentExpenseId, newWs, token, remarks || "");
      setSnackbarMessage(
        currentStatusAction === "Approve"
          ? "Expense forwarded to Finance successfully!"
          : "Expense sent back to user for correction."
      );
      setSnackbarSeverity("success");
      setSnackbarOpen(true);

      setIsRemarksModalOpen(false);
      setRemarks("");
      setCurrentExpenseId(null);
      setCurrentStatusAction("");
      setRefreshKey((k) => k + 1);
    } catch (err) {
      console.error("Update error:", err);
      const msg = err?.response?.data?.message || `Failed to ${currentStatusAction.toLowerCase()} expense.`;
      setSnackbarMessage(msg);
      setSnackbarSeverity("error");
      setSnackbarOpen(true);
    }
  };
// **NEW**: Handler for Bulk Rejection submission

  const handleBulkRejectSubmit = async () => {
  if (!token) return;

  // Basic validation
  if (!bulkRejectRemarks.trim()) {
    setSnackbarMessage("Remarks are required for bulk rejection.");
    setSnackbarSeverity("warning");
    setSnackbarOpen(true);
    return;
  }

  const idsToReject = filteredExpenses
    .filter((e) => e.workflowStatus === 2)
    .map((e) => e.expenseId);

  if (idsToReject.length === 0) {
    setSnackbarMessage("No expenses are eligible for rejection.");
    setSnackbarSeverity("info");
    setSnackbarOpen(true);
    return;
  }

  try {
    // Use Promise.all to send all requests concurrently
    await Promise.all(
      idsToReject.map(id =>
        // Using the existing API function for single workflow updates
        expenseApi.updateExpenseWorkflow(id, 5, token, bulkRejectRemarks)
      )
    );

    setSnackbarMessage(`Rejected ${idsToReject.length} expense(s) successfully.`);
    setSnackbarSeverity("success");
    setSnackbarOpen(true);

    // Close modal, reset state, and refresh the data
    setIsBulkRejectModalOpen(false);
    setBulkRejectRemarks("");
    setRefreshKey((k) => k + 1);

  } catch (err) {
    console.error("Bulk reject error:", err);
    const msg = err?.response?.data?.message || "Failed to reject one or more expenses.";
    setSnackbarMessage(msg);
    setSnackbarSeverity("error");
    setSnackbarOpen(true);
  }
  };


  const isEditable = (workflowStatus) => {
    return workflowStatus === 2 || workflowStatus === 5 || workflowStatus === 7; // Pending or Rejected
  };
  
  const getStatusLabel = (workflowStatus) => {
    switch(workflowStatus) {
      case 2: return "Pending";
      case 3: return "Pending with Finance";
      case 4: return "Approved";
      case 5: return "Rejected";
       case 7: return "Correction Requested";
      default: return "Pending";
    }
  };
  
  const getStatusColor = (workflowStatus) => {
    switch(workflowStatus) {
      case 4: return "success";
      case 5:
      case 7: return "error";
      default: return "warning";
    }
  };


  return (
    <Box sx={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
      <CssBaseline />

      <AppBar
        position="fixed"
        elevation={1}
        sx={{
          zIndex: (theme) => theme.zIndex.drawer + 1,
          background: "linear-gradient(to right, #22c55e, #16a34a)",
          color: "white",
        }}
      >
        <Toolbar sx={{ justifyContent: "space-between" }}>
          <Box sx={{ display: "flex", alignItems: "center" }}>
            {!isDesktop && (
              <IconButton color="inherit" edge="start" sx={{ mr: 2 }}>
                <MenuIcon />
              </IconButton>
            )}
            <Typography onClick={() => navigate('/ManagerHome')}   sx={{ cursor: 'pointer' }} variant="h6" fontWeight="bold">
              Manager Dashboard | {departmentName} Department
            </Typography>
          </Box>
          <Button color="inherit" onClick={logoutUser} startIcon={<LogoutIcon />}>
            Logout
          </Button>
        </Toolbar>
      </AppBar>

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: { xs: 2, sm: 3 },
          background: "linear-gradient(to bottom right, #ecfdf5, #d1fae5)",
        }}
      >
        <Toolbar />

        {/* Cards */}
        <Grid container spacing={2} mb={4}>
          {/* <Grid item xs={12} sm={6} md={3}>
            <StatCard
              title="This Month"
              value={thisMonthExpenses}
              icon={<CalendarMonthIcon fontSize="large" />}
              color={{ bg: "#f0fdf4", text: "#166534" }}
            />
          </Grid> */}
          <Grid item xs={12} sm={6} md={3}>
            <StatCard
              title="Department Limit"
              value={departmentLimit}
              icon={<AccountBalanceWalletIcon fontSize="large" />}
              color={{ bg: "#e0f2fe", text: "#0369a1" }}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard
              title="Used Till Date"
              value={usedTillDate}
              icon={<CurrencyRupeeIcon fontSize="large" />}
              color={{ bg: "#fee2e2", text: "#991b1b" }}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard
              title="Balance"
              value={balance}
              icon={<BalanceIcon fontSize="large" />}
              color={{ bg: "#e0f7fa", text: "#006064" }}
            />
          </Grid>
              <Grid item xs={12} sm={6} md={3}>
            <StatCard 
              title="Cash in Hand" 
              value={formatCurrency(cashInHand)} 
              icon={<CurrencyRupeeIcon fontSize="large" />} 
              color={{ bg: '#fffde7', text: '#f9a825' }} // Light Yellow/Amber
            />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard 
              title="Cash in Bank" 
              value={formatCurrency(cashInBank)} 
              icon={<AccountBalanceIcon fontSize="large" />} 
              color={{ bg: '#e8f5e9', text: '#388e3c' }} // Light Green/Dark Green
            />
          </Grid>
        </Grid>
       

        {/* Filters */}
        <Box sx={{ display: "flex", gap: 2, mb: 2, flexWrap: "wrap" }}>
          <FormControl sx={{ minWidth: 140 }}>
            <InputLabel>Month</InputLabel>
            <Select
              label="Month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
            >
              {months.map((m) => (
                <MenuItem key={m.value} value={m.value}>
                  {m.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl sx={{ minWidth: 120 }}>
            <InputLabel>Year</InputLabel>
            <Select
              label="Year"
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
            >
              {years.map((y) => (
                <MenuItem key={y} value={y}>
                  {y}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl sx={{ minWidth: 220 }}>
            <InputLabel>Status</InputLabel>
            <Select
              label="Status"
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
            >
              {statuses.map((s) => (
                <MenuItem key={s.value} value={s.value}>
                  {s.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>

        {/* Forward All (only show if at least one WS=2 is visible) */}
        {filteredExpenses.some((e) => e.workflowStatus === 2) && (
          <Box sx={{ mb: 2, textAlign: "right" }}>
            <Button
              variant="contained"
              color="success"
              startIcon={<ForwardIcon />}
              // onClick={handleForwardAllToFinance}
              onClick={() => setIsForwardModalOpen(true)} 
            >
              Forward All to Finance
            </Button>
             {/* **NEW**: Reject All Button */}
        <Button
          variant="outlined"
          color="error"
          startIcon={<CloseIcon />}
          onClick={() => setIsBulkRejectModalOpen(true)}
          sx={{ ml: 2 }} // Adds space between the buttons
        >
          Reject All
        </Button>
          </Box>
        )}

        {/* Table */}
        {isLoading ? (
          <Box sx={{ textAlign: "center", py: 4 }}>
            <CircularProgress />
          </Box>
        ) : error ? (
          <Typography color="error">{error}</Typography>
        ) : filteredExpenses.length === 0 ? (
          <Typography>No {selectedStatus.toLowerCase()} expenses found.</Typography>
        ) : (
          <TableContainer component={Paper}>
            <Table>
              <TableHead sx={{ bgcolor: "#f3f4f6" }}>
                <TableRow>
                  <TableCell>S No.</TableCell>
                  <TableCell>User</TableCell>
                  <TableCell>Bill No.</TableCell>
                  <TableCell>Bill Date</TableCell>
                  <TableCell>Description</TableCell>
                  <TableCell>Amount</TableCell>
                  <TableCell>Category</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Remarks</TableCell>
                  <TableCell>View</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredExpenses.map((expense, index) => (
                  <TableRow key={expense.expenseId} hover>
                    <TableCell>{index + 1}</TableCell>
                    <TableCell>{expense.userName}</TableCell>
                    <TableCell>{expense.billNo}</TableCell>
                    <TableCell>
                      {formatDate(expense.expenseDate)}
                    </TableCell>
                    <TableCell>{expense.particulars}</TableCell>
                    <TableCell>₹{parseFloat(expense.amount).toFixed(2)}</TableCell>
                    <TableCell>{expense.categoryName ? expense.categoryName : 'N/A'}</TableCell>
                    <TableCell>
                      <Chip
                        label={getStatusLabel(expense.workflowStatus)}
                        color={getStatusColor(expense.workflowStatus)}
                      />
                    </TableCell>
                    <TableCell>{expense.remark || 'N/A'}</TableCell>
                    <TableCell>
                       <IconButton
                        size="small"
                        color="primary"
                        onClick={() => handlePreview(expense)}
                       >
                         <VisibilityIcon />
                       </IconButton>
                       {expense.workflowStatus === 2 && (
                          <>
                            <Button
                              size="small"
                              variant="contained"
                              color="success"
                              sx={{ ml: 1, mb: 0.5 }}
                              onClick={() => {
                                setCurrentExpenseId(expense.expenseId);
                                setCurrentStatusAction("Approve");
                                setIsRemarksModalOpen(true);
                              }}
                            >
                              Approve
                            </Button>
                            <Button
                              size="small"
                              variant="outlined"
                              color="warning"
                              sx={{ ml: 1, mb: 0.5 }}
                              onClick={() => {
                                setCurrentExpenseId(expense.expenseId);
                                setCurrentStatusAction("Send for Correction");
                                setIsRemarksModalOpen(true);
                              }}
                            >
                              Send for Correction
                            </Button>
                          </>
                        )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Box>

      {/* Snackbar */}
      {/* <Snackbar open={snackbarOpen} autoHideDuration={4000} onClose={handleSnackbarClose}>
        <Alert severity={snackbarSeverity} onClose={handleSnackbarClose}>
          {snackbarMessage}
        </Alert>
      </Snackbar> */}

        <Snackbar
  open={snackbarOpen}
  autoHideDuration={4000}
  onClose={handleSnackbarClose}
  anchorOrigin={{ vertical: 'top', horizontal: 'center' }} // <<-- ADD THIS
  // Optional: Add a slight top margin if needed, but 'top' anchor is usually enough
  // sx={{ mt: 8 }} 
>
    <Alert 
      severity={snackbarSeverity} 
      onClose={handleSnackbarClose}
      sx={{ minWidth: { xs: '90vw', sm: 400 }, fontSize: '1.1rem' }} // <<-- MODIFY ALERT
    >
      {snackbarMessage}
    </Alert>
</Snackbar>

      {/* Remarks Modal */}
      <Modal open={isRemarksModalOpen} onClose={() => setIsRemarksModalOpen(false)}>
        <Box
          sx={{
            position: "absolute", top: "50%", left: "50%",
            transform: "translate(-50%, -50%)",
            bgcolor: "white", p: 3, borderRadius: 2, width: 400, boxShadow: 24,
          }}
        >
          <Typography variant="h6">Add Remarks</Typography>
          <TextField
            fullWidth multiline rows={4} sx={{ mt: 2 }}
            value={remarks} onChange={(e) => setRemarks(e.target.value)}
            placeholder="Enter remarks (optional)"
          />
          <Box sx={{ textAlign: "right", mt: 2 }}>
            <Button sx={{ mr: 1 }} onClick={() => setIsRemarksModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="contained"
              color={currentStatusAction === "Approved" ? "success" : "error"}
              onClick={handleStatusUpdate}
            >
              {currentStatusAction}
            </Button>
          </Box>
        </Box>
      </Modal>
      

  {/* **NEW**: Bulk Reject Remarks Modal */}
  <Modal open={isBulkRejectModalOpen} onClose={() => setIsBulkRejectModalOpen(false)}>
    <Box
      sx={{
        position: "absolute", top: "50%", left: "50%",
        transform: "translate(-50%, -50%)",
        bgcolor: "white", p: 3, borderRadius: 2, width: 400, boxShadow: 24,
      }}
    >
      <Typography variant="h6">Add Remarks for All Rejections</Typography>
      <TextField
        fullWidth
        multiline
        rows={4}
        sx={{ mt: 2 }}
        value={bulkRejectRemarks}
        onChange={(e) => setBulkRejectRemarks(e.target.value)}
        placeholder="Enter mandatory remarks for rejection"
        label="Remarks"
      />
      <Box sx={{ textAlign: "right", mt: 2 }}>
        <Button sx={{ mr: 1 }} onClick={() => setIsBulkRejectModalOpen(false)}>
          Cancel
        </Button>
        <Button
          variant="contained"
          color="error"
          onClick={handleBulkRejectSubmit}
        >
          Reject All
        </Button>
      </Box>
    </Box>
  </Modal>
{/* **NEW**: Forward All with Remarks Modal */}
<Modal open={isForwardModalOpen} onClose={() => setIsForwardModalOpen(false)}>
  <Box
    sx={{
      position: "absolute", top: "50%", left: "50%",
      transform: "translate(-50%, -50%)",
      bgcolor: "white", p: 3, borderRadius: 2, width: 400, boxShadow: 24,
    }}
  >
    <Typography variant="h6">Forward Expenses with Remarks</Typography>
    <Typography variant="body2" sx={{ mt: 2, mb: 1 }}>
      You are forwarding{' '}
      {filteredExpenses.filter(e => e.workflowStatus === 2).length}
      {' '}pending expenses to Finance.
    </Typography>
    <TextField
      fullWidth
      multiline
      rows={4}
      sx={{ mt: 1 }}
      value={forwardRemarks}
      onChange={(e) => setForwardRemarks(e.target.value)}
      placeholder="Enter remarks (optional)"
      label="Remarks"
    />
    <Box sx={{ textAlign: "right", mt: 2 }}>
      <Button sx={{ mr: 1 }} onClick={() => {
        setIsForwardModalOpen(false);
        setForwardRemarks(""); // Reset remarks on cancel
      }}>
        Cancel
      </Button>
      <Button
        variant="contained"
        color="success"
        onClick={handleForwardAllToFinance}
      >
        Confirm & Forward
      </Button>
    </Box>
  </Box>
</Modal>

      {/* Preview Modal */}
      <Modal open={isPreviewModalOpen} onClose={handlePreviewClose}>
        <Box
          sx={{
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            bgcolor: "white",
            p: 4,
            borderRadius: 2,
            boxShadow: 24,
            width: 600, // Fixed width
            overflowY: 'auto'
          }}
        >
          <Typography variant="h6" component="h2" gutterBottom>
            Expense Details
          </Typography>
          {previewExpense && (
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                  <Typography variant="body1">
                    <strong>Bill No:</strong> {previewExpense.billNo}
                  </Typography>
                  <Typography variant="body1">
                    <strong>Bill Date:</strong> {formatDate(previewExpense.expenseDate)}
                  </Typography>
                  <Typography variant="body1">
                    <strong>Amount:</strong> ₹{parseFloat(previewExpense.amount).toFixed(2)}
                  </Typography>
                  <Typography variant="body1">
                    <strong>Category:</strong> {previewExpense.categoryName}
                  </Typography>
                  <Typography variant="body1">
                    <strong>Description:</strong> {previewExpense.particulars}
                  </Typography>
                  <Typography variant="body1" component="div" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <strong>Status:</strong> <Chip label={getStatusLabel(previewExpense.workflowStatus)} color={getStatusColor(previewExpense.workflowStatus)} />
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={12}>
                <Typography variant="h6" gutterBottom fontWeight="bold">📎 Attachments</Typography>
                {previewAttachments.length > 0 ? (
                    <List dense sx={{ py: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                        {previewAttachments.map((attachment, index) => {
                            const isPdf = (attachment.fileName || "").toLowerCase().endsWith(".pdf");
                            const isImg = /\.(png|jpg|jpeg|gif|webp)$/i.test(attachment.fileName || "");
                            return (
                                <ListItem key={index} sx={{ flexDirection: 'column', alignItems: 'flex-start', mb: 1, p: 1, border: '1px dashed #cbd5e1', borderRadius: 2, bgcolor: '#f8fafc' }}>
                                    <Stack direction="row" spacing={2} alignItems="center" width="100%" justifyContent="space-between" sx={{ mb: 1 }}>
                                        <Link href={attachment.url} target="_blank" rel="noopener noreferrer" sx={{ fontWeight: 'bold', maxWidth: '70%', wordBreak: 'break-all' }}>
                                            {cleanFileName(attachment.fileName)}
                                        </Link>
                                        <Button
                                            variant="contained"
                                            size="small"
                                            startIcon={<DownloadIcon />}
                                            href={attachment.url}
                                            download={attachment.fileName}
                                            target="_blank"
                                            rel="noopener"
                                            sx={{ py: 0.5, px: 1.5, textTransform: 'none', fontSize: '0.75rem', fontWeight: 'bold' }}
                                        >
                                            Download
                                        </Button>
                                    </Stack>
                                    {isImg && (
                                        <Box component="img" src={attachment.url} alt={attachment.fileName}
                                            sx={{ mt: 1, maxWidth: "100%", maxHeight: 240, borderRadius: 1, boxShadow: 1, objectFit: 'contain' }}
                                        />
                                    )}
                                    {isPdf && (
                                        <Box component="iframe" src={attachment.url} title={attachment.fileName}
                                            sx={{ mt: 1, width: "100%", height: 350, border: "1px solid #e2e8f0", borderRadius: 1 }}
                                        />
                                    )}
                                </ListItem>
                            );
                        })}
                    </List>
                ) : (
                    <Typography>No attachments found.</Typography>
                )}
              </Grid>
              {/* // Inside the Modal's Box, after the Attachments section */}
              <Grid item xs={12}>
                <Typography variant="h6" gutterBottom>Remarks History</Typography>
                {/* {   console.log("Rendering ApprovalHistory:", previewRemarkHistory.approvalHistory)  }   */}
                {previewRemarkHistory?.approvalHistory?.length > 0 ? (
                  // console.log("Rendering ApprovalHistory:", previewExpense.ApprovalHistory),
                    <List dense sx={{ py: 0 }}>
                        {previewRemarkHistory.approvalHistory.map((history, index) => (
                            <ListItem key={index} disableGutters sx={{ flexDirection: 'column', alignItems: 'flex-start' }}>
                                <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                                    {history.approvedByUserName} ({history.approvedByUserDepartmentName})
                                </Typography>
                                <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                                    Status: {history.status} on {formatDate(history.createdAt)}
                                </Typography>
                                <Typography variant="body1" sx={{ mt: 0.5 }}>
                                    "{history.comments}"
                                </Typography>
                            </ListItem>
                        ))}
                    </List>
                ) : (
                    <Typography>No remarks found.</Typography>
                )}
              </Grid>
            </Grid>
          )}
          <Box sx={{ mt: 3, textAlign: 'right' }}>
            <Button onClick={handlePreviewClose} variant="contained">Close</Button>
          </Box>
        </Box>
      </Modal>
      
      {/* **NEW**: Edit Expense Modal */}
      <Modal open={isEditModalOpen} onClose={() => setIsEditModalOpen(false)}>
        <Box
          sx={{
            position: "absolute", top: "50%", left: "50%",
            transform: "translate(-50%, -50%)",
            width: { xs: '90%', sm: 500 },
            maxHeight: '90vh',
            overflowY: 'auto',
            bgcolor: 'transparent',
            p: 0,
          }}
        >
          {expenseToEdit && (
            <ExpenseForm
              expenseToEdit={expenseToEdit}
              onSubmitSuccess={handleEditSuccess}
              onClose={() => setIsEditModalOpen(false)}
              balance={balanceRaw}
              deptLimit={deptLimitRaw}
            />
          )}
        </Box>
      </Modal>
      <Box
        component="footer"
        sx={{
          width: '100%',
          bgcolor: '#f9fafb',
          color: '#666',
          py: 2,
          textAlign: 'center',
          borderTop: '1px solid #e0e0e0',
          mt: 'auto',
        }}
      >
        <Typography variant="body2">© 2025 Imprest App. All rights reserved.</Typography>
      </Box>
    </Box>
    
  );
};

export default ManagerDashboard;