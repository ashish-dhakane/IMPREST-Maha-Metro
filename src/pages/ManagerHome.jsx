import React, { useEffect, useState, useRef } from "react";
import {
  AppBar, Toolbar, Typography, Box, CssBaseline, useMediaQuery,
  Card, CardContent, Chip, CircularProgress, Snackbar, Alert, Grid,
  FormControl, InputLabel, Select, MenuItem, Button,
  ButtonGroup, ClickAwayListener, Grow, Popper, MenuList, Paper
} from "@mui/material";
import LogoutIcon from "@mui/icons-material/Logout";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import CloudDownloadIcon from "@mui/icons-material/CloudDownload";
import ArrowDropDownIcon from "@mui/icons-material/ArrowDropDown";

import { useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import departmentApi from "../api/departmentApi"; 
import expenseApi from "../api/expenseApi";
import ReportDownloadManager from "../components/ReportDownloadLogic";

// Helper function to format currency
const formatCurrency = (n) =>
  isNaN(n) ? "₹0.00" : `₹${Number(n).toFixed(2)}`;

// Data for all 12 months
const monthsData = [
    { value: 1, label: "January" }, { value: 2, label: "February" }, { value: 3, label: "March" },
    { value: 4, label: "April" },   { value: 5, label: "May" },      { value: 6, label: "June" },
    { value: 7, label: "July" },    { value: 8, label: "August" },   { value: 9, label: "September" },
    { value: 10, label: "October" },{ value: 11, label: "November" },{ value: 12, label: "December" },
];

// Month Card component for the 12‑month view
const MonthCard = ({ label, totalAmount, pendingCount, onClick }) => (
  <Card
    onClick={onClick}
    sx={{
      cursor: 'pointer',
      p: 3,
      minHeight: 120,
      minWidth: 150,
      borderRadius: 2,
      boxShadow: pendingCount > 0 ? '0 0 15px rgba(22, 163, 74, 0.6)' : 2,
      border: pendingCount > 0 ? '2px solid #16a34a' : '1px solid #e0e0e0',
      transition: 'box-shadow 0.3s, border 0.3s',
      '&:hover': {
        boxShadow: pendingCount > 0 ? 8 : 4,
        transform: 'translateY(-2px)'
      },
      position: 'relative',
      overflow: 'hidden',
      backgroundColor: pendingCount > 0 ? '#f0fdf4' : '#ffffff',
    }}
  >
    {pendingCount > 0 && (
      <Chip
        label={`Pending: ${pendingCount}`}
        size="small"
        color="success"
        sx={{
          position: 'inherit',
          top: 0,
          right: 0,
          borderTopRightRadius: 8,
          borderBottomLeftRadius: 8,
          height: '24px',
          fontWeight: 'bold',
          zIndex: 1,
        }}
      />
    )}
    <CardContent sx={{ p: 0, '&:last-child': { pb: 0 } }}>
      <Typography variant="h6" fontWeight="bold" sx={{ mb: 1 }}>
        {label}
      </Typography>
      <Typography variant="subtitle1" color="text.secondary" fontWeight="bold">
        {/* You may show totalAmount if needed */}
        {/* Pending: */}
      </Typography>
    </CardContent>
  </Card>
);

const MonthlyOverview = () => {
  const { token, logoutUser, user } = useAuth();
  const navigate = useNavigate();
  const isDesktop = useMediaQuery("(min-width:600px)");
  const now = new Date();

  // Existing state
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [monthlySummary, setMonthlySummary] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  // NEW STATE: To hold the fetched department name
  const [departmentName, setDepartmentName] = useState(user?.departmentName || 'Department');

  const years = Array.from({ length: 1 }, (_, i) => now.getFullYear() - i);

  // --- New states for download feature ---
  const [reportMonth, setReportMonth] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const anchorRef = useRef(null);

  const options = ['Download Report (PDF)', 'Download Attachments (ZIP)'];

  // Snackbar state
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');
  const [snackbarSeverity, setSnackbarSeverity] = useState('info');

  const showSnackbar = (msg, severity = 'info') => {
    setSnackbarMessage(msg);
    setSnackbarSeverity(severity);
    setSnackbarOpen(true);
  };
  const handleSnackbarClose = () => {
    setSnackbarOpen(false);
  };

    useEffect(() => {
    const fetchDept = async () => {
      if (!token || !user?.departmentId) return;
      try {
        const dept = await departmentApi.getDepartmentById(user.departmentId, token);
        // const limit = Number(dept?.limit) || 0; // Removed: only getting the name
        // setDeptLimitRaw(limit); // Removed
        // setDepartmentLimit(formatCurrency(limit)); // Removed
        setDepartmentName( dept?.departmentName || "N/A"); // <-- Use the name
      } catch (e) {
        console.error("Error fetching department:", e);
        // setDeptLimitRaw(0); // Removed
        // setDepartmentLimit("₹N/A"); // Removed
        setDepartmentName(user?.departmentName || "N/A"); // Fallback to user data or N/A
      }
    };
    fetchDept();
    // Dependency list must include all variables used inside the effect
  }, [token, user?.departmentId, user?.departmentName]);

  // ---- Fetch 12-Month Summary for Selected Year ----
  useEffect(() => {
    const fetchMonthlySummary = async () => {
      if (!token || !user?.departmentId || !selectedYear) return;
      setIsLoading(true);
      setError("");
      try {
        const data = await expenseApi.getMonthlySummaryForManager(
          user.departmentId,
          selectedYear,
          token
        );
        
        const summaryMap = new Map(data.map(item => [item.month, item]));
        
        const fullSummary = monthsData.map(m => {
          const apiData = summaryMap.get(m.value) || { pendingCount: 0, totalAmount: 0 };
          return {
            month: m.value,
            label: m.label,
            pendingCount: apiData.pendingCount,
            totalAmount: apiData.totalAmount || 0,
          };
        });
        setMonthlySummary(fullSummary);
      } catch (e) {
        console.error("Error fetching monthly summary:", e);
        setError("Failed to load monthly expense summary.");
        setMonthlySummary([]);
      } finally {
        setIsLoading(false);
      }
    };
    fetchMonthlySummary();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, user?.departmentId, selectedYear]);

  // Handler to navigate to ManagerDashboard with month/year filters
  const handleMonthCardClick = (month) => {
    navigate(`/manager-dashboard/${selectedYear}/${month}`);
  };

  // --- Download Handlers ---
  const handleDownloadReport = async () => {
    if (!reportMonth || !selectedYear || !user?.departmentId) {
      showSnackbar("Please select both month and year to download report.", "warning");
      return;
    }
    try {
      showSnackbar("Generating report...", "info");
      const response = await expenseApi.generateExpenseReportPdf(
        user.departmentId,
        selectedYear,
        reportMonth,
        token
      );
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ExpenseReport_${reportMonth}-${selectedYear}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
      showSnackbar("Report downloaded successfully!", "success");
    } catch (err) {
      console.error("Error downloading report:", err);
      showSnackbar("No report available for the selected month.", "error");
    }
  };

  
  const handleDownloadAttachments = async () => {
    if (!reportMonth || !selectedYear || !user?.departmentId) {
      showSnackbar("Select both month and year to download attachments.", "warning");
      return;
    }
    try {
      showSnackbar("Preparing attachments...", "info");
      const response = await expenseApi.downloadMonthlyAttachments(
        user.departmentId,
        selectedYear,
        reportMonth,
        token
      );
      const blob = new Blob([response.data], { type: 'application/zip' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Attachments_${reportMonth}-${selectedYear}.zip`;
      a.click();
      window.URL.revokeObjectURL(url);
      showSnackbar("Attachments downloaded successfully!", "success");
    } catch (err) {
      console.error("Attachment download failed:", err);
      showSnackbar("Failed to download attachments.", "error");
    }
  };

  // Split button handlers
  const handleMainButtonClick = () => {
    if (selectedIndex === 0) {
      handleDownloadReport();
    } else {
      handleDownloadAttachments();
    }
  };

  const handleMenuItemClick = (event, index) => {
    setSelectedIndex(index);
    setOpen(false);
    if (index === 0) handleDownloadReport();
    else handleDownloadAttachments();
  };

  const handleToggle = () => {
    setOpen(prev => !prev);
  };

  const handleClose = (event) => {
    if (anchorRef.current && anchorRef.current.contains(event.target)) {
      return;
    }
    setOpen(false);
  };

  return (
    <Box sx={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
      <CssBaseline />
      {/* <AppBar position="static" elevation={0} sx={{ borderBottom: "1px solid #e0e0e0" }}> */}
      <AppBar position="static" elevation={1} sx={{ zIndex: (theme) => theme.zIndex.drawer + 1, background: "linear-gradient(to right, #22c55e, #16a34a)", color: "white", }}>
        <Toolbar>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            Manager Overview | {departmentName || 'Department'}
          </Typography>
          <Button color="inherit" onClick={logoutUser} startIcon={<LogoutIcon />}>
            Logout
          </Button>
        </Toolbar>
      </AppBar>

      {/* <Box component="main" sx={{ flexGrow: 1, p: isDesktop ? 3 : 1 }}> */}
      <Box component="main" sx={{ flexGrow: 1, p: { xs: 2, sm: 3 }, background: "linear-gradient(to bottom right, #ecfdf5, #d1fae5)", }}>
        <Typography variant="h4" gutterBottom fontWeight="bold" sx={{ color: "#16a34a" }}>
          Monthly Expense Overview
        </Typography>

     <Grid container spacing={3} sx={{ mb: 4 }}>
          {/* 1. Year Selector (For Monthly Overview context) */}
          <Grid item xs={12} sm={4}>
            <FormControl fullWidth size="small">
              <InputLabel>Select Year for Overview</InputLabel>
              <Select
                value={selectedYear}
                label="Select Year for Overview"
                onChange={(e) => setSelectedYear(e.target.value)}
              >
                {years.map((y) => (
                  <MenuItem key={`overview-${y}`} value={y}>
                    {y}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          {/* 2. Report Download Manager (New Component Integration) */}
          <Grid item xs={12} sm={8}>
            <ReportDownloadManager 
              showSnackbar={showSnackbar} 
              availableYears={years} 
            />
          </Grid>
        </Grid>
        
      

        {/* <Popper open={open} anchorEl={anchorRef.current} transition disablePortal>
          {({ TransitionProps, placement }) => (
            <Grow
              {...TransitionProps}
              style={{ transformOrigin: placement === 'bottom' ? 'center top' : 'center bottom' }}
            >
              <Paper>
                <ClickAwayListener onClickAway={handleClose}>
                  <MenuList>
                    {options.map((option, index) => (
                      <MenuItem
                        key={option}
                        disabled={index === selectedIndex}
                        selected={index === selectedIndex}
                        onClick={(event) => handleMenuItemClick(event, index)}
                      >
                        {option}
                      </MenuItem>
                    ))}
                  </MenuList>
                </ClickAwayListener>
              </Paper>
            </Grow>
          )}
        </Popper> */}

        {/* 12-Month Cards */}
        {isLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 5 }}>
            <CircularProgress />
          </Box>
        ) : error ? (
          <Alert severity="error">{error}</Alert>
        ) : (
          <Grid container spacing={3}>
            {monthlySummary.map((summary) => (
              <Grid item xs={12} sm={6} md={4} lg={3} key={summary.month}>
                <MonthCard
                  label={summary.label}
                  totalAmount={summary.totalAmount}
                  pendingCount={summary.pendingCount}
                  onClick={() => handleMonthCardClick(summary.month)}
                />
              </Grid>
            ))}
          </Grid>
        )}
      </Box>

      <Box
        component="footer"
        sx={{
          width: '100%', bgcolor: '#f9fafb', color: '#666', py: 2,
          textAlign: 'center', borderTop: '1px solid #e0e0e0', mt: 'auto',
        }}
      >
        <Typography variant="body2">© {now.getFullYear()} Imprest Application System. All rights reserved.</Typography>
      </Box>

      <Snackbar open={snackbarOpen} autoHideDuration={6000} onClose={handleSnackbarClose}    anchorOrigin={{ vertical: 'top', horizontal: 'center' }}>
        <Alert onClose={handleSnackbarClose} severity={snackbarSeverity} sx={{ width: "100%" }}>
          {snackbarMessage}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default MonthlyOverview;
