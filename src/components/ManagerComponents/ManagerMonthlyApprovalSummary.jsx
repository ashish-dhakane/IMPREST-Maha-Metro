import React, { useState, useEffect, useCallback } from 'react';
import {
  Box, Typography, Breadcrumbs, Link, Button,
  Paper, TableContainer, Table, TableHead, TableBody, TableRow, TableCell,
  TablePagination, CircularProgress,
} from '@mui/material';
import HomeIcon from '@mui/icons-material/Home';
import { useNavigate } from "react-router-dom";
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
// import ClearAllIcon from '@mui/icons-material/ClearAll';
import DownloadIcon from '@mui/icons-material/Download';
import { useAuth } from '../../contexts/AuthContext';
import expenseApi from '../../api/expenseApi';
import { formatDate } from '../../utils/dateFormatter';

const headCells = [
  { id: 'sno', label: 'S.No.', sortable: false },
  { id: 'month', label: 'Month' },
  { id: 'billDate', label: 'Bill Date' },
  { id: 'status', label: 'Status' },
  { id: 'pendingWith', label: 'Pending With' },
  { id: 'total', label: 'Total', sortable: false }, 
  { id: 'action', label: 'Action', sortable: false },
];

const MonthlyApprovalSummary = ({ onViewMonth, onBackClick, onEditMonth }) => {
  const { token, user } = useAuth();
  const navigate = useNavigate();

  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [order, setOrder] = useState('desc');
  const [orderBy, setOrderBy] = useState('month');

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalCount, setTotalCount] = useState(0);

  const handleDownloadZip = async (row) => {
    try {
      const exp = row.expenses?.[0];
      const date = exp ? new Date(exp.expenseDate || exp.createdAt) : new Date();
      const monthNum = date.getMonth() + 1;
      const yearNum = date.getFullYear();
      const deptId = user?.departmentId;

      if (!deptId) {
        alert("Department ID not found.");
        return;
      }

      const response = await expenseApi.downloadMonthlyAttachments(deptId, yearNum, monthNum, token);
      
      const blob = new Blob([response.data], { type: 'application/zip' });
      const downloadUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = `bills-${row.month.replace(/\s+/g, '-')}.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(downloadUrl);
    } catch (err) {
      console.error("ZIP download failed:", err);
      alert("No attachments found for this month, or download failed.");
    }
  };

  const handleViewMonth = (monthData) => {
    if (monthData) {
      onViewMonth(monthData);
    }
  };
    
  const getMonthDataObject = (row) => ({
    month: row.rawMonth,
    expenses: row.expenses,
    attachments: row.attachments,
    approverId: row.expenses?.[0]?.approverId || '', 
  });

  const fetchData = useCallback(async () => {
    // FIX 1: Ensure departmentId exists before firing the request
    if (!token || !user?.departmentId) return;

    setLoading(true);
    try {
      // FIX 2: Pass departmentId (and potentially role) to the API call
      // Update this if your API method name is different (e.g., getExpensesByDepartment)
const now = new Date();
const response = await expenseApi.getDepartmentExpenses(
  token,
  now.getMonth() + 1,
  now.getFullYear(),
  'All'
);let expenses = Array.isArray(response) ? response : [];
const attachments = [];
      const groupedByMonth = expenses.reduce((acc, expense) => {
        const date = new Date(expense.expenseDate);
const monthLabel = expense.monthOfExpense || 
                   new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(date);
const groupKey = expense.batchReferenceId || monthLabel;

if (!acc[groupKey]) {
          acc[groupKey] = {
            expenses: [],
            statuses: new Set(),
            rawMonth: monthLabel,
          };
        }
        acc[groupKey].expenses.push(expense);
        acc[groupKey].statuses.add(expense.status || expense.workflowStatus);
        return acc;
      }, {});

      const formatted = Object.values(groupedByMonth).map((monthGroup, index) => {
        const totalAmount = monthGroup.expenses.reduce(
          (sum, exp) => sum + (parseFloat(exp.amount) || 0),
          0
        );

        return {
          sno: index + 1,
          month: monthGroup.rawMonth,
          status: [...monthGroup.statuses].join(', ') || 'Pending',
          pendingWith: 'Manager',
          total: totalAmount.toFixed(2),
          rawMonth: monthGroup.rawMonth,
          expenses: monthGroup.expenses,
          billDate: monthGroup.expenses?.[0]?.billDate || monthGroup.expenses?.[0]?.expenseDate || null,
          attachments: attachments.filter(att =>
            monthGroup.expenses.some(exp => exp.batchReferenceId === att.batchReferenceId)
          ),
        };
      });

      setData(formatted);
      setTotalCount(formatted.length);
    } catch (error) {
      console.error('Failed to fetch monthly approval summary:', error);
      setData([]);
      setTotalCount(0);
    } finally {
      setLoading(false);
    }
  }, [token, user?.departmentId]); // Added dependency

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleRequestSort = (property) => {
    if (property === 'action' || property === 'sno') return;
    const isAsc = orderBy === property && order === 'asc';
    setOrder(isAsc ? 'desc' : 'asc');
    setOrderBy(property);
  };

  const handleChangePage = (event, newPage) => setPage(newPage);
  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  return (
    <Box>
      {/* Action Buttons */}
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, mb: 2 }}>
        {onBackClick && (
          <Button
            variant="contained"
            onClick={onBackClick}
            sx={{ bgcolor: '#00BFFF', '&:hover': { bgcolor: '#009ACD' }, color: '#fff' }}
          >
            Back
          </Button>
        )}
        <Button
          variant="contained"
          startIcon={<DownloadIcon />}
          sx={{ bgcolor: '#00BFFF', '&:hover': { bgcolor: '#009ACD' }, color: '#fff' }}
        >
          Export to Excel
        </Button>
      </Box>

      {/* Breadcrumbs */}
      <Box sx={{ mb: 2 }}>
        <Breadcrumbs aria-label="breadcrumb">
          <Link underline="hover" sx={{ display: 'flex', alignItems: 'center' }} color="inherit" href="#" onClick={onBackClick || (() => navigate('/'))}>
            <HomeIcon sx={{ mr: 0.5 }} fontSize="inherit" />
            Dashboard
          </Link>
          <Typography color="text.primary">Monthly Approval Summary</Typography>
        </Breadcrumbs>
      </Box>

      {/* Table */}
      <Paper sx={{ width: '100%', overflow: 'hidden', borderRadius: 2, boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
        <TableContainer sx={{ maxHeight: 600 }}>
          <Table stickyHeader>
            <TableHead>
              <TableRow>
                {headCells.map((headCell) => (
                  <TableCell
                    key={headCell.id}
                    sortDirection={orderBy === headCell.id ? order : false}
                    sx={{
                      bgcolor: '#E0F2F7',
                      color: '#1E293B',
                      fontWeight: 'bold',
                      whiteSpace: 'nowrap',
                      cursor: headCell.sortable !== false ? 'pointer' : 'default',
                    }}
                    onClick={() => handleRequestSort(headCell.id)}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: headCell.id === 'action' ? 'center' : 'flex-start' }}>
                      {headCell.label}
                      {orderBy === headCell.id && (
                        <Box component="span" sx={{ ml: 0.5 }}>
                          {order === 'desc' ? <ArrowDownwardIcon fontSize="small" /> : <ArrowUpwardIcon fontSize="small" />}
                        </Box>
                      )}
                    </Box>
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>

            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={headCells.length} align="center">
                    <CircularProgress size={24} />
                    <Typography>Loading summary...</Typography>
                  </TableCell>
                </TableRow>
              ) : data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={headCells.length} align="center">
                    <Typography>No data available.</Typography>
                  </TableCell>
                </TableRow>
              ) : (
                data
                  .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                  .map((row) => (
                    <TableRow
                      hover
                      key={row.sno}
                      sx={{
                        cursor: 'pointer',
                        '&:hover': { backgroundColor: '#E6F4FF' },
                      }}
                      onClick={() =>
                        handleViewMonth({
                          month: row.rawMonth,
                          expenses: row.expenses,
                          attachments: row.attachments,
                        })
                      }
                    >
                      <TableCell>{row.sno}</TableCell>
                      <TableCell>{row.month}</TableCell>
                      <TableCell>{row.billDate ? formatDate(row.billDate) : '—'}</TableCell>
                      <TableCell>{row.status}</TableCell>
                      <TableCell>{row.pendingWith}</TableCell>
                      <TableCell>₹{row.total}</TableCell>
                      <TableCell align="center">
                        <Button
                          variant="contained"
                          color="primary"
                          size="small"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleViewMonth({
                              month: row.rawMonth,
                              expenses: row.expenses,
                              attachments: row.attachments,
                            });
                          }}
                          sx={{
                            minWidth: '90px',
                            padding: '4px 8px',
                            fontSize: '0.75rem',
                            textTransform: 'none',
                            bgcolor: '#3B82F6',
                            '&:hover': { bgcolor: '#3B82F6E0' },
                          }}
                        >
                          View
                        </Button>
                        <Button
                          variant="contained"
                          color="secondary"
                          size="small"
                          onClick={(e) => {
                            e.stopPropagation();
                            onEditMonth(getMonthDataObject(row));
                          }}
                          sx={{
                            marginLeft: 1, 
                            minWidth: '70px',
                            padding: '4px 8px',
                            fontSize: '0.75rem',
                            textTransform: 'none',
                            bgcolor: '#FF5722',
                            '&:hover': { bgcolor: '#E64A19' },
                          }}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="contained"
                          color="info"
                          size="small"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDownloadZip(row);
                          }}
                          sx={{
                            marginLeft: 1, 
                            minWidth: '110px',
                            padding: '4px 8px',
                            fontSize: '0.75rem',
                            textTransform: 'none',
                            bgcolor: '#0EA5E9',
                            '&:hover': { bgcolor: '#0284C7' },
                          }}
                        >
                          Download ZIP
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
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
          labelDisplayedRows={({ from, to, count }) => `Showing ${from} to ${to} of ${count} entries`}
        />
      </Paper>
    </Box>
  );
}; 

export default MonthlyApprovalSummary;