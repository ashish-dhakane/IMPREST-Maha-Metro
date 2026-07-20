import React, { useState, useEffect } from 'react';
import {
  Box,
  Card,
  CardContent,
  CardHeader,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Typography,
  Snackbar,
  Alert,
  CircularProgress,
  Chip,
  IconButton,
} from '@mui/material';
import { Edit as EditIcon, Delete as DeleteIcon } from '@mui/icons-material';
import departmentManagerApi from '../api/departmentManagerApi';
import { useAuth } from '../contexts/AuthContext';

export default function DepartmentManagerAssignment() {
  const { token, user } = useAuth();
  const [departments, setDepartments] = useState([]);
  const [availableManagers, setAvailableManagers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedDepartment, setSelectedDepartment] = useState(null);
  const [selectedManager, setSelectedManager] = useState('');
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });

  // Delete Confirmation State
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deptToDelete, setDeptToDelete] = useState(null);

  // ... (rest of the useEffects and other functions remain the same)

  useEffect(() => {
    if (user && !['Admin', 'Finance'].includes(user.role)) {
      setSnackbar({
        open: true,
        message: 'You do not have permission to manage department managers',
        severity: 'error'
      });
    }
  }, [user]);

  useEffect(() => {
    if (token) {
      fetchData();
    }
  }, [token]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [deptsRes, managersRes] = await Promise.all([
        departmentManagerApi.getAllDepartmentsWithManagers(token),
        departmentManagerApi.getAvailableManagers(token)
      ]);
      setDepartments(deptsRes.data || []);
      setAvailableManagers(managersRes.data || []);
    } catch (error) {
      console.error('Error fetching data:', error);
      setSnackbar({
        open: true,
        message: 'Failed to load departments and managers',
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDialog = (dept) => {
    setSelectedDepartment(dept);
    setSelectedManager(dept.manager_id?.toString() || '');
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setSelectedDepartment(null);
    setSelectedManager('');
  };

  const handleAssignManager = async () => {
    if (!selectedManager) {
      setSnackbar({ open: true, message: 'Please select a manager', severity: 'warning' });
      return;
    }
    try {
      setLoading(true);
      await departmentManagerApi.assignManagerToDepartment(selectedDepartment.department_id, parseInt(selectedManager), token);
      setSnackbar({ open: true, message: 'Manager assigned successfully!', severity: 'success' });
      handleCloseDialog();
      await fetchData();
    } catch (error) {
      setSnackbar({ open: true, message: error.response?.data?.message || 'Failed to assign manager', severity: 'error' });
    } finally {
      setLoading(false);
    }
  };

  // Updated Remove Logic
  const handleRemoveManager = (deptId) => {
    setDeptToDelete(deptId);
    setDeleteConfirmOpen(true);
  };

  const handleConfirmDelete = async () => {
    try {
      setLoading(true);
      setDeleteConfirmOpen(false);
      await departmentManagerApi.removeManagerFromDepartment(deptToDelete, token);
      setSnackbar({ open: true, message: 'Manager removed successfully!', severity: 'success' });
      await fetchData();
    } catch (error) {
      console.error('Error removing manager:', error);
      setSnackbar({ open: true, message: 'Failed to remove manager', severity: 'error' });
    } finally {
      setLoading(false);
      setDeptToDelete(null);
    }
  };

  if (!['Admin', 'Finance'].includes(user?.role)) {
    return <Box sx={{ p: 3 }}><Alert severity="error">You do not have permission to access this page</Alert></Box>;
  }

  return (
    <Box sx={{ p: 3 }}>
      {/* ... (Existing Card, Table, and Assignment Dialog JSX) ... */}
      
      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteConfirmOpen} onClose={() => setDeleteConfirmOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ color: '#DC2626', fontWeight: 'bold' }}>
          Remove Manager
        </DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to remove the manager from this department? This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteConfirmOpen(false)} variant="outlined">
            Cancel
          </Button>
          <Button
            onClick={handleConfirmDelete}
            variant="contained"
            color="error"
            disabled={loading}
          >
            {loading ? <CircularProgress size={24} /> : 'Yes, Remove'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar remains at the bottom */}
    </Box>
  );
}