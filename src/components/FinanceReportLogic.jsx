import React, { useState, useRef, useEffect } from 'react';
import {
  Box, Typography, FormControl, InputLabel, Select, MenuItem,
  ButtonGroup, Button, ClickAwayListener, Grow, Popper, MenuList, Paper
} from '@mui/material';
import CloudDownloadIcon from '@mui/icons-material/CloudDownload';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import ArrowDropDownIcon from '@mui/icons-material/ArrowDropDown';

import { useAuth } from '../contexts/AuthContext';
import expenseApi from '../api/expenseApi';

// --- Reusable Constants ---

const options = ['Download Report (PDF)', 'Download Attachments (ZIP)'];
const months = [
  { value: 0, label: 'Yearly Report' },
  { value: 1, label: 'January' }, { value: 2, label: 'February' },
  { value: 3, label: 'March' }, { value: 4, label: 'April' },
  { value: 5, label: 'May' }, { value: 6, label: 'June' },
  { value: 7, label: 'July' }, { value: 8, label: 'August' },
  { value: 9, label: 'September' }, { value: 10, label: 'October' },
  { value: 11, label: 'November' }, { value: 12, label: 'December' },
];
const navMonths = months.filter(m => m.value > 0);

// --- Component Definition ---

const ReportDownloadManager = ({ showSnackbar, availableYears, availableDepartments = [] }) => {
  const { token, user } = useAuth();
  const defaultDepartmentId = user?.departmentId;

  // State for Report/Attachment Download
  const [reportMonth, setReportMonth] = useState('');
  const [reportYear, setReportYear] = useState('');
  // NEW STATE: Allows selection of department, defaults to logged-in user's department
  const [selectedDepartmentId, setSelectedDepartmentId] = useState(''); 

  // Effect to set the default department ID once the user data is loaded
  useEffect(() => {
    if (defaultDepartmentId && selectedDepartmentId === '') {
      setSelectedDepartmentId(defaultDepartmentId);
    }
  }, [defaultDepartmentId, selectedDepartmentId]);

  // Split Button State
  const [open, setOpen] = useState(false);
  const anchorRef = useRef(null);
  const [selectedIndex, setSelectedIndex] = useState(0); // Default to Report

  // --- Dropdown Handlers (Report Download) ---

  const handleReportMonthChange = (event) => {
    setReportMonth(event.target.value);
  };

  const handleReportYearChange = (event) => {
    setReportYear(event.target.value);
  };
  
  // NEW HANDLER: For department selection
  const handleDepartmentChange = (event) => {
    setSelectedDepartmentId(event.target.value);
  };

  // --- Core Download Logic (Report PDF) ---

  /**
   * Generates and downloads a PDF expense report (Monthly or Yearly).
   */
  const handleGenerateReportPdf = async (isMonthly, month, year) => {
    // **LOGIC CHANGE: Use selectedDepartmentId**
    const departmentToUse = selectedDepartmentId || defaultDepartmentId;

    // 1. Check for mandatory fields
    // **LOGIC CHANGE: Use departmentToUse**
    if (!departmentToUse || !year) {
      showSnackbar("Please select a year and a department to download the report.", "warning");
      return;
    }

    if (isMonthly && month === '') {
      showSnackbar("Please select a month to download the monthly report.", "warning");
      return;
    }

    const reportMonthParam = isMonthly ? month : null;
    let period;
    if (isMonthly) {
      const monthName = navMonths.find(m => m.value === month)?.label;
      period = `${monthName} (${year})`;
    } else {
      period = `Yearly (${year})`;
    }

    try {
      showSnackbar(`Generating ${period} expense report...`, "info");

      // **LOGIC CHANGE: Pass departmentToUse to API**
      const response = await expenseApi.generateExpenseReportPdf(departmentToUse, year, reportMonthParam, token);

      if (response.data.message) {
        showSnackbar(response.data.message, "success");
      } else {
        const content = response.data;
        const contentDisposition = response.headers?.['content-disposition'];
        const fileNameMatch = contentDisposition ? contentDisposition.match(/filename="(.+)"/) : null;
        const fileName = fileNameMatch ? fileNameMatch[1] : `ExpenseReport_${isMonthly ? `${month}-${year}` : `${year}`}.pdf`;

        const url = window.URL.createObjectURL(new Blob([content]));
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', fileName);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
        showSnackbar(`Report downloaded successfully: ${fileName}`, "success");
      }

    } catch (error) {
      console.error('Report generation failed:', error);
      let errorMessage = 'Error generating report. Please check server logs.';
      
      if (error.response?.status === 404) {
          // **NO DATA FOUND SCENARIO**
          errorMessage = `No expenses found to generate the report for ${period}.`;
      } else if (error.response?.data?.message) {
          errorMessage = `Report generation failed: ${error.response.data.message}`;
      }
      
      showSnackbar(errorMessage, "error");
    }
  };

  /**
   * Determines report type and calls the PDF generation function.
   */
  const handleDownloadReport = () => {
    const isMonthly = reportMonth !== 0 && reportMonth !== '';
    handleGenerateReportPdf(isMonthly, reportMonth, reportYear);
  };


  // --- Core Download Logic (Attachments - MODIFIED) ---

  /**
   * Downloads a ZIP file containing attachments for a specific month/year or the entire year.
   */
  const handleDownloadAttachments = async () => {
    // **LOGIC CHANGE: Use selectedDepartmentId**
    const departmentToUse = selectedDepartmentId || defaultDepartmentId;

    // 1. Validation (Requires at least a year and a department)
    // **LOGIC CHANGE: Use departmentToUse**
    if (!token || !departmentToUse || !reportYear) {
      showSnackbar("Please select a year and a department to download attachments.", 'warning');
      return;
    }
    
    const isYearly = reportMonth === 0;
    const isMonthly = reportMonth !== '' && reportMonth !== 0;

    let apiCall;
    let filename;
    let period;

    if (isYearly) {
      // YEARLY Attachment Download Logic
      period = `Yearly (${reportYear})`;
      filename = `All_Attachments_${reportYear}.zip`;
      
      if (expenseApi.downloadYearlyAttachments) {
          // **LOGIC CHANGE: Pass departmentToUse to API**
          apiCall = expenseApi.downloadYearlyAttachments(departmentToUse, reportYear, token);
      } else {
          showSnackbar("Yearly attachment download is not implemented on the API wrapper.", 'error');
          return;
      }

    } else if (isMonthly) {
      // MONTHLY Attachment Download Logic
      const monthName = navMonths.find(m => m.value === reportMonth)?.label;
      period = `${monthName} (${reportYear})`;
      filename = `${monthName}_${reportYear}_Attachments.zip`;
      // **LOGIC CHANGE: Pass departmentToUse to API**
      apiCall = expenseApi.downloadMonthlyAttachments(departmentToUse, reportYear, reportMonth, token);
      
    } else {
        // Handles reportMonth === '' (nothing selected)
        showSnackbar("Please select a specific month or 'Yearly Report' to download attachments.", 'warning');
        return;
    }

    try {
      showSnackbar(`Preparing ${period} attachments for download...`, 'info');

      const response = await apiCall;

      if (response.data.type === 'application/zip') {
        const url = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', filename);
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(url);
        showSnackbar("✅ Attachments downloaded successfully!", 'success');
      } else {
        showSnackbar("❌ Download failed: Unexpected response format or no attachments found.", 'error');
      }
    } catch (error) {
      let errorMessage = `❌ Download Failed. A network or server error occurred for ${period}.`;
      
      if (error.response?.status === 404) {
        // **NO ATTACHMENTS FOUND SCENARIO**
        errorMessage = `❌ Download Failed: No attachments available for ${period}.`;
        showSnackbar(errorMessage, 'error');
      } else if (error.response?.data?.message) {
        errorMessage = `❌ Download Failed: ${error.response.data.message}`;
        showSnackbar(errorMessage, 'error');
      } else {
        showSnackbar(errorMessage, 'error');
      }
    }
  };


  // --- Split Button Handlers (UNCHANGED) ---

  const handleMainButtonClick = () => {
    if (selectedIndex === 0) {
      handleDownloadReport();
    } else if (selectedIndex === 1) {
      handleDownloadAttachments();
    }
  };

  const handleMenuItemClick = (event, index) => {
    setSelectedIndex(index);
    setOpen(false);
    // Execute the appropriate download handler based on index
    if (index === 0) {
      handleDownloadReport();
    } else if (index === 1) {
      handleDownloadAttachments();
    }
  };

  const handleToggle = () => {
    setOpen((prevOpen) => !prevOpen);
  };

  const handleClose = (event) => {
    if (anchorRef.current && anchorRef.current.contains(event.target)) {
      return;
    }
    setOpen(false);
  };

  // **LOGIC CHANGE: Disable button if department, month, or year are not selected**
  const isReportSelected = (selectedDepartmentId !== '') && (reportYear !== '') && (reportMonth !== '');

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 4, bgcolor: 'white', p: 3, borderRadius: 2, boxShadow: 1 }}>
      <Box sx={{ display: 'flex', alignItems: 'center' }}>
        <Typography variant="h6" sx={{ mr: 3, color: '#black' }}>
          Report Download Selection
        </Typography>
        
        {/* NEW DEPARTMENT SELECTION DROPDOWN */}
        {(availableDepartments.length > 0) && (
          <FormControl sx={{ minWidth: 150, mr: 2 }} size="small">
            <InputLabel>Department</InputLabel>
            <Select
              value={selectedDepartmentId}
              label="Department"
              onChange={handleDepartmentChange}
            >
              <MenuItem value="">
                <em>Select Department</em>
              </MenuItem>
              {availableDepartments.map((d) => (
                <MenuItem key={`dept-${d.id}`} value={d.id}>
                  {d.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        )}

        <FormControl sx={{ minWidth: 150, mr: 2 }} size="small">
          <InputLabel>Report Type/Month</InputLabel>
          <Select
            value={reportMonth}
            label="Report Type/Month"
            onChange={handleReportMonthChange}
          >
            <MenuItem value="">
              <em>Select Type</em>
            </MenuItem>
            {months.map((m) => (
              <MenuItem key={`report-${m.value}`} value={m.value}>
                {m.label}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <FormControl sx={{ minWidth: 100 , mr: 2}} size="small">
          <InputLabel>Report Year</InputLabel>
          <Select
            value={reportYear}
            label="Report Year"
            onChange={handleReportYearChange}
          >
            <MenuItem value="">
              <em>Select Year</em>
            </MenuItem>
            {availableYears.map((y) => (
              <MenuItem key={`report-${y}`} value={y}>
                {y}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Box>

      {/* Report/Attachment Button */}
      <Box sx={{ ml: 'auto' }}>
        <ButtonGroup variant="contained" ref={anchorRef} aria-label="split button" size="small"
          disabled={!isReportSelected}
        >
          <Button
            onClick={handleMainButtonClick}
            startIcon={selectedIndex === 0 ? <PictureAsPdfIcon /> : <CloudDownloadIcon />}
            sx={{
              backgroundColor: '#388e3c',
              '&:hover': { backgroundColor: '#2e7d32' },
            }}
          >
            {options[selectedIndex]}
          </Button>
          <Button
            size="small"
            aria-controls={open ? 'split-button-menu' : undefined}
            aria-expanded={open ? 'true' : undefined}
            aria-label="select download option"
            aria-haspopup="menu"
            onClick={handleToggle}
            sx={{
              backgroundColor: '#388e3c',
              '&:hover': { backgroundColor: '#2e7d32' },
            }}
          >
            <ArrowDropDownIcon />
          </Button>
        </ButtonGroup>
      </Box>

      {/* Report Popper (Must remain outside the button container) */}
      <Popper
        sx={{ zIndex: 2000 }}
        open={open}
        anchorEl={anchorRef.current}
        role={undefined}
        transition
        disablePortal
      >
        {({ TransitionProps, placement }) => (
          <Grow
            {...TransitionProps}
            style={{
              transformOrigin:
                placement === 'bottom' ? 'center top' : 'center bottom',
            }}
          >
            <Paper>
              <ClickAwayListener onClickAway={handleClose}>
                <MenuList id="split-button-menu" autoFocusItem>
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
      </Popper>
    </Box>
  );
};

export default ReportDownloadManager;