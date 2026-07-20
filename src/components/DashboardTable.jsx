import React, { useState, useEffect } from 'react';
import {
  Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Paper, Typography, Box, Chip, CircularProgress,
  IconButton
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import VisibilityIcon from '@mui/icons-material/Visibility';
import { useAuth } from '../contexts/AuthContext';
import expenseApi from '../api/expenseApi';
import { formatDate } from '../utils/dateFormatter';

const getWorkflowLabel = (workflowStatus) => {
  switch (workflowStatus) {
    case 0:
      return 'Draft';
    case 1:
      return 'Submitted';
    case 2:
      return 'Pending with Manager';
    case 3:
      return 'Pending with Finance L1';
    case 8:
      return 'Pending with Finance L2';
    case 9:
      return 'Pending with Finance L3';
    case 10:
      return 'Correction Needed';
    case 11:
      return 'Pending with Final Approval';
    case 4:
      return 'Approved';
    case 5:
      return 'Rejected';
    case 7:
      return 'Rejected by Manager';
    default:
      return 'Unknown';
  }
};

const getStatusColor = (workflowStatus) => {
  switch (workflowStatus) {
    case 4:
      return 'success';
    case 0:
    case 1:
      return 'warning';
    case 2:
      return 'info';
    case 3:
    case 8:
    case 9:
    case 11:
      return 'primary';
    case 10:
      return 'warning';
    case 5:
    case 7:
      return 'error';
    default:
      return 'default';
  }
};

const DashboardTable = ({ onRefresh, month, year, onEdit, onDelete, onTableDataChange, isManager = false, departmentId = null, onPreview }) => {
  const { token } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tableExpenses, setTableExpenses] = useState([]);

  useEffect(() => {
    const fetchExpenses = async () => {
      if (!token) return;
      setIsLoading(true);

      try {
        let fetchedExpenses = [];

        if (isManager && departmentId) {
          // For manager view, fetch expenses for a specific department.
          fetchedExpenses = await expenseApi.getDepartmentExpensesById(
            token,
            month,
            year,
            departmentId,
            'All'
          );
        } else {
          fetchedExpenses = await expenseApi.getAllExpenses(token, month, year);
        }

        const sortedExpenses = fetchedExpenses.sort(
          (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
        );

        setTableExpenses(sortedExpenses);

        if (onTableDataChange) {
          onTableDataChange(sortedExpenses);
        }
      } catch (err) {
        console.error("Error fetching expenses for table:", err);
        setError("Failed to load expenses. Please try again.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchExpenses();
  }, [token, onRefresh, month, year, isManager, departmentId]);

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 200 }}>
        <CircularProgress />
        <Typography variant="h6" sx={{ ml: 2 }}>Loading Expenses...</Typography>
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ textAlign: 'center', py: 4 }}>
        <Typography color="error">{error}</Typography>
      </Box>
    );
  }

  if (tableExpenses.length === 0) {
    return (
      <Box sx={{ textAlign: 'center', py: 4 }}>
        <Typography variant="h6" color="text.secondary">No expenses to display for the selected month.</Typography>
        <Typography variant="body2" color="text.secondary">Try selecting a different month or submit a new expense!</Typography>
      </Box>
    );
  }

  const isEditableOrDeletable = (workflowStatus) => {
    return workflowStatus === 1 || workflowStatus === 5 || workflowStatus === 7 || workflowStatus === 10;
  };

  // Add this inside parent component
// useEffect(() => {
//   const interval = setInterval(() => {
//     setRefreshTrigger(p => p + 1); // This causes DashboardTable to re-fetch
//   },  2 * 60 * 1000); // refresh every 2mins

//   return () => clearInterval(interval);
// }, []);


  return (
    <Box>
      <TableContainer component={Paper} elevation={1}>
        <Table>
          <TableHead sx={{ bgcolor: '#f3f4f6' }}>
            <TableRow>
              <TableCell><strong>S No.</strong></TableCell>
              <TableCell><strong>Bill No.</strong></TableCell>
              <TableCell><strong>Bill Date</strong></TableCell>
              <TableCell><strong>Description</strong></TableCell>
              <TableCell><strong>Category</strong></TableCell>
              <TableCell><strong>Amount</strong></TableCell>
              <TableCell><strong>Status</strong></TableCell>
              <TableCell><strong>Remark</strong></TableCell>
              <TableCell align="center"><strong>Actions</strong></TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {tableExpenses.map((expense, index) => (
              // console.log("Rendering expense:", expense),
              <TableRow hover key={expense.expenseId}>
                <TableCell>{index + 1}</TableCell>
                <TableCell>{expense.billNo}</TableCell>
                <TableCell>{formatDate(expense.expenseDate)}</TableCell>
                <TableCell>{expense.particulars}</TableCell>
                <TableCell>{expense.categoryName || 'NA'}</TableCell>
                <TableCell>₹{parseFloat(expense.amount).toFixed(2)}</TableCell>
                <TableCell>
                  <Chip
                    label={getWorkflowLabel(expense.workflowStatus)}
                    color={getStatusColor(expense.workflowStatus)}
                  />
                </TableCell>
                <TableCell>{expense.remark || 'NA'}</TableCell>  
                <TableCell align="center">
                  {/* Preview Button */}
                  <IconButton
                    aria-label="preview"
                    onClick={() => onPreview(expense)}
                    color="primary"
                    size="small"
                    // disabled={!expense.attachments || expense.attachments.length === 0}
                  >
                    <VisibilityIcon />
                  </IconButton>

                  {/* Edit Button */}
                  <IconButton
                    aria-label="edit"
                    onClick={() => onEdit(expense)}
                    color="primary"
                    size="small"
                    disabled={!isEditableOrDeletable(expense.workflowStatus)}
                  >
                    <EditIcon />
                  </IconButton>

                  {/* Delete Button */}
                  <IconButton
                    aria-label="delete"
                    onClick={() => onDelete(expense)}
                    color="error"
                    size="small"
                    disabled={!isEditableOrDeletable(expense.workflowStatus)}
                  >
                    <DeleteIcon />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
};

export default DashboardTable;