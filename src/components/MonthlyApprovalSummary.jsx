

import React, { useState, useEffect, useCallback } from 'react';
import {
  Box, Typography, Breadcrumbs, Link, Button,
  Paper, TableContainer, Table, TableHead, TableBody, TableRow, TableCell,
  TablePagination, CircularProgress, Chip,
} from '@mui/material';
import HomeIcon from '@mui/icons-material/Home';
import { useNavigate } from "react-router-dom";
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import DownloadIcon from '@mui/icons-material/Download';
import { useAuth } from '../contexts/AuthContext';
import expenseApi from '../api/expenseApi';

const headCells = [
  { id: 'sno', label: 'S.No.', sortable: false },
  { id: 'month', label: 'Month' },
  { id: 'status', label: 'Status' },
  { id: 'pendingWith', label: 'Pending With' },
  { id: 'total', label: 'Total', sortable: false },
  { id: 'action', label: 'Action', sortable: false },
];

const MonthlyApprovalSummary = ({ onViewMonth, onBackClick, onEditMonth }) => {

  const { token } = useAuth();
  const navigate = useNavigate();

  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);

  const [order, setOrder] = useState('desc');
  const [orderBy, setOrderBy] = useState('month');

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // const handleViewMonth = (row) => {
  //   onViewMonth?.({
  //     month: row.rawMonth,
  //     expenses: row.expenses,
  //     attachments: row.attachments,
  //   });
  // };
  const handleViewMonth = (row) => {
  if (!row) return;

  const monthData = getMonthDataObject(row);

  console.log("VIEW DATA:", monthData); // debug

  if (onViewMonth) {
    onViewMonth(monthData);
  }
};

  // const getMonthDataObject = (row) => ({
  //   month: row.rawMonth,
  //   expenses: row.expenses,
  //   attachments: row.attachments,
  //   approverId: row.expenses?.[0]?.approverId || '',
  // });
  const getMonthDataObject = (row) => ({
  month: row.rawMonth,
  expenses: row.expenses || [],
  attachments: row.attachments || [],
  approverId: row.expenses?.[0]?.approverId || null,
  }); 

  // 🔥 MAIN FIXED FUNCTION
  const fetchData = useCallback(async () => {
    if (!token) return;

    setLoading(true);

    try {
      const response = await expenseApi.getMyExpensesWithAttachments(token);
      console.log("response data", response.data);
      
      // const expenses = response.data || [];
      const expenses = Array.isArray(response.data)
        ? response.data
        : Object.values(response.data || {});

      // ✅ GROUP BY MONTH
      const grouped = expenses.reduce((acc, exp) => {
        const month = exp.month_of_expense || 'Unknown';

        if (!acc[month]) {
          acc[month] = {
            rawMonth: month,
            expenses: [],
          };
        }

        acc[month].expenses.push(exp);

        return acc;
      }, {});

      // ✅ FORMAT DATA
      let formatted = Object.values(grouped).map((group, index) => {

        const totalAmount = group.expenses.reduce(
          (sum, e) => sum + (parseFloat(e.amount) || 0),
          0
        );

        // ✅ CLEAN STATUS LOGIC — now uses workflow_status for accuracy
        const workflowStatuses = group.expenses.map(e => e.workflow_status || e.workflowStatus || 0);
        const statuses = group.expenses.map(e => e.status);

        let finalStatus = 'Pending';
        let pendingWith = 'Manager';
        let rejectionReason = null;
        let rejectedBy = null;

        if (workflowStatuses.includes(10)) {
          const correctionExp = group.expenses.find(e => (e.workflow_status || e.workflowStatus) === 10);
          const managerReason = correctionExp?.rejection_reason || correctionExp?.rejectionReason;
          const financeReason = correctionExp?.finance_rejection_reason || correctionExp?.financeRejectionReason;
          if (financeReason) {
            finalStatus = 'Finance Rejected';
            pendingWith = 'User';
            rejectionReason = financeReason;
            rejectedBy = correctionExp?.rejected_by_name || 'Finance';
          } else if (managerReason) {
            finalStatus = 'Manager Rejected';
            pendingWith = 'User';
            rejectionReason = managerReason;
            rejectedBy = correctionExp?.rejected_by_name || 'Manager';
          } else {
            finalStatus = 'Correction Requested';
            pendingWith = 'User';
          }
        } else if (workflowStatuses.includes(5)) {
          finalStatus = 'Finance Rejected';
          pendingWith = '—';
          const rejectedExp = group.expenses.find(e => (e.workflow_status || e.workflowStatus) === 5);
          rejectionReason = rejectedExp?.finance_rejection_reason || rejectedExp?.financeRejectionReason;
          rejectedBy = rejectedExp?.rejected_by_name || 'Finance';
        } else if (statuses.includes('Rejected')) {
          finalStatus = 'Manager Rejected';
          pendingWith = '—';
          const rejectedExp = group.expenses.find(e => e.status === 'Rejected');
          rejectionReason = rejectedExp?.rejection_reason || rejectedExp?.rejectionReason;
          rejectedBy = rejectedExp?.rejected_by_name || 'Manager';
        } else if (workflowStatuses.includes(4)) {
          finalStatus = 'Fully Approved';
          pendingWith = '✅ Done';
        } else if (workflowStatuses.includes(11)) {
          finalStatus = 'Pending Final Approval';
          pendingWith = 'Final Approval';
        } else if (workflowStatuses.includes(9)) {
          finalStatus = 'Pending Finance L3';
          pendingWith = 'Finance L3';
        } else if (workflowStatuses.includes(8)) {
          finalStatus = 'Pending Finance L2';
          pendingWith = 'Finance L2';
        } else if (workflowStatuses.includes(3)) {
          finalStatus = 'Pending Finance L1';
          pendingWith = 'Finance L1';
        } else if (statuses.includes('Approved')) {
          finalStatus = 'Manager Approved';
          pendingWith = 'Finance L1';
        } else if (statuses.includes('Pending')) {
          finalStatus = 'Pending';
          pendingWith = 'Manager';
        }

        // ✅ ATTACHMENTS
        const attachments = group.expenses.flatMap(e => e.attachments || []);

        return {
          sno: index + 1,
          month: group.rawMonth,
          status: finalStatus,
          pendingWith,
          total: totalAmount.toFixed(2),
          rawMonth: group.rawMonth,
          expenses: group.expenses,
          attachments,
          rejectionReason,
          rejectedBy,
        };
      });

      // ✅ SORTING (FIXED)
      formatted.sort((a, b) => {
        if (orderBy === 'month') {
          return order === 'asc'
            ? new Date(a.month) - new Date(b.month)
            : new Date(b.month) - new Date(a.month);
        }

        if (orderBy === 'status') {
          return order === 'asc'
            ? a.status.localeCompare(b.status)
            : b.status.localeCompare(a.status);
        }

        return 0;
      });

      setData(formatted);

    } catch (error) {
      console.error('Error fetching data:', error);
      setData([]);
    } finally {
      setLoading(false);
    }

  }, [token, order, orderBy]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleRequestSort = (property) => {
    if (property === 'action' || property === 'sno') return;

    const isAsc = orderBy === property && order === 'asc';
    setOrder(isAsc ? 'desc' : 'asc');
    setOrderBy(property);
  };

  return (
    <Box>

      {/* Buttons */}
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 2 }}>
        {onBackClick && (
          <Button variant="contained" onClick={onBackClick}>
            Back
          </Button>
        )}
        {/* <Button variant="contained" startIcon={<DownloadIcon />}>
          Export to Excel
        </Button> */}
      </Box>

      {/* Breadcrumb */}
      <Breadcrumbs>
        <Link onClick={onBackClick || (() => navigate('/'))}>
          <HomeIcon /> Dashboard
        </Link>
        <Typography>Monthly Approval Summary</Typography>
      </Breadcrumbs>

      {/* Table */}
      <Paper sx={{ mt: 2 }}>
        <TableContainer>
          <Table>

            <TableHead>
              <TableRow>
                {headCells.map((cell) => (
                  <TableCell
                    key={cell.id}
                    onClick={() => handleRequestSort(cell.id)}
                    sx={{ cursor: cell.sortable !== false ? 'pointer' : 'default' }}
                  >
                    {cell.label}
                    {orderBy === cell.id && (
                      order === 'desc'
                        ? <ArrowDownwardIcon fontSize="small" />
                        : <ArrowUpwardIcon fontSize="small" />
                    )}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>

            <TableBody>

              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} align="center">
                    <CircularProgress />
                  </TableCell>
                </TableRow>
              ) : data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} align="center">
                    No data
                  </TableCell>
                </TableRow>
              ) : (
                data
                  .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                  .map((row) => (

                    <TableRow
                      key={row.sno}
                      hover
                      onClick={() => handleViewMonth(row)}
                    >
                      <TableCell>{row.sno}</TableCell>
                      <TableCell>{row.month}</TableCell>
                      <TableCell>
                        <Box>
                          <Chip
                            label={row.status}
                            size="small"
                            color={
                              row.status.includes('Approved') ? 'success' :
                              row.status.includes('Rejected') ? 'error' :
                              row.status.includes('Finance') ? 'warning' :
                              'default'
                            }
                          />
                          {row.rejectionReason && (
                            <Typography variant="caption" color="error.main" display="block" sx={{ mt: 0.5, maxWidth: 200 }}>
                              {row.rejectedBy ? `By ${row.rejectedBy}: ` : ''}{row.rejectionReason}
                            </Typography>
                          )}
                        </Box>
                      </TableCell>
                      <TableCell>{row.pendingWith}</TableCell>
                      <TableCell>₹{row.total}</TableCell>

                      <TableCell>
                        <Button
                          size="small"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleViewMonth(row);
                          }}
                        >
                        View
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    </Box>
  );
};

export default MonthlyApprovalSummary;