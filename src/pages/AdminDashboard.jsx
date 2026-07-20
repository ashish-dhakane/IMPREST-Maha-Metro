import React, { useEffect, useState } from 'react';
import {
  AppBar, Toolbar, Typography, Button, Box, Container, Paper,
  Table, TableBody, TableCell, TableHead, TableRow, Modal, Tab, Tabs,
  TextField, Select, MenuItem, InputLabel, FormControl, CircularProgress,
  Chip, IconButton, Tooltip, Dialog, DialogTitle, DialogContent,
  DialogContentText, DialogActions, Snackbar, Alert, Stack, Avatar,
} from '@mui/material';
import LogoutIcon             from '@mui/icons-material/Logout';
import PersonAddIcon          from '@mui/icons-material/PersonAdd';
import EditIcon               from '@mui/icons-material/Edit';
import DeleteIcon             from '@mui/icons-material/Delete';
import AddIcon                from '@mui/icons-material/Add';
import PeopleIcon             from '@mui/icons-material/People';
import BusinessIcon           from '@mui/icons-material/Business';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import SupervisorAccountIcon  from '@mui/icons-material/SupervisorAccount';

import { useAuth }   from '../contexts/AuthContext';
import userApi       from '../api/userApi';
import departmentApi from '../api/departmentApi';
import axiosInstance from '../api/axiosConfig';
import RegisterPage  from '../pages/RegisterPage';

// ─── helpers ─────────────────────────────────────────────────────────────────
const formatINR = v =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0 }).format(v || 0);

const ROLE_COLORS = {
  admin:   { bg: '#FEF3C7', color: '#92400E' },
  manager: { bg: '#DCFCE7', color: '#166534' },
  user:    { bg: '#DBEAFE', color: '#1E40AF' },
};
const roleChip = (r = '') => ROLE_COLORS[(r || '').toLowerCase()] || { bg: '#F1F5F9', color: '#475569' };

// ─── shared style tokens ──────────────────────────────────────────────────────
const thSx = { bgcolor: '#1E3A5F', color: '#E2E8F0', fontWeight: 700, fontSize: '0.8rem', py: 1.5 };
const tdSx = { fontSize: '0.82rem', py: 1.2 };
const rowSx = i => ({
  bgcolor: i % 2 === 0 ? '#fff' : '#F8FAFC',
  '&:hover': { bgcolor: '#EFF6FF', transition: 'background 0.15s' },
});

// ─── sub-components ───────────────────────────────────────────────────────────
const FormModal = ({ open, onClose, title, children }) => (
  <Modal open={open} onClose={onClose}>
    <Paper sx={{
      position: 'absolute', top: '50%', left: '50%',
      transform: 'translate(-50%,-50%)',
      width: { xs: '90%', sm: 500 }, maxHeight: '90vh', overflowY: 'auto',
      p: 4, borderRadius: 3, boxShadow: 24,
    }}>
      <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>{title}</Typography>
      {children}
    </Paper>
  </Modal>
);

const TabPanel = ({ children, value, index }) => (
  <div hidden={value !== index}>
    {value === index && <Box sx={{ pt: 3 }}>{children}</Box>}
  </div>
);

const TAB_ICONS  = [<PeopleIcon />, <BusinessIcon />, <SupervisorAccountIcon />];
const TAB_LABELS = ['Users & Managers', 'Departments', 'Assign Managers'];

// ─── main component ───────────────────────────────────────────────────────────
export default function AdminDashboard() {
  const { token, logoutUser, role } = useAuth();

  const [tabValue,      setTabValue]      = useState(0);
  const [users,         setUsers]         = useState([]);
  const [departments,   setDepartments]   = useState([]);
  const [managers,      setManagers]      = useState([]);
  const [availableMgrs, setAvailableMgrs] = useState([]);
  const [roles,         setRoles]         = useState([]);
  const [loading,       setLoading]       = useState(true);

  const [registerModalOpen, setRegisterModalOpen] = useState(false);
  const [editModalOpen,     setEditModalOpen]     = useState(false);
  const [currentUser,       setCurrentUser]       = useState(null);
  const [currentDepartment, setCurrentDepartment] = useState({ departmentName: '', description: '', limit: 0, departmentCode: '' });
  const [assignModal,       setAssignModal]       = useState({ open: false, departmentId: null, departmentName: '' });
  const [selectedManagerId, setSelectedManagerId] = useState('');

  const [deleteDialog, setDeleteDialog] = useState({ open: false, type: '', id: null, name: '' });
  const [snack,        setSnack]        = useState({ open: false, message: '', severity: 'success' });
  const toast = (message, severity = 'success') => setSnack({ open: true, message, severity });

  // ── search / filter state ──────────────────────────────────────────────────
  const [userSearch,   setUserSearch]   = useState('');
  const [roleFilter,   setRoleFilter]   = useState('all');
  const [deptFilter,   setDeptFilter]   = useState('all');

  // ── fetch ──────────────────────────────────────────────────────────────────
  const fetchData = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const [u, d, m, am, r] = await Promise.all([
        userApi.getAllUsers(token),
        departmentApi.getAllDepartments(token),
        axiosInstance.get('/department-managers',              { headers: { Authorization: `Bearer ${token}` } }),
        axiosInstance.get('/department-managers/available/list', { headers: { Authorization: `Bearer ${token}` } }),
        axiosInstance.get('/roles/getRoles',                   { headers: { Authorization: `Bearer ${token}` } }),
      ]);

      setUsers(Array.isArray(u) ? u : u?.data || []);
      setDepartments(Array.isArray(d) ? d : d?.data || []);

      const mgrsData = m.data?.data || m.data || [];
      setManagers(Array.isArray(mgrsData) ? mgrsData : []);

      const amData = am.data?.data || am.data || [];
      setAvailableMgrs(Array.isArray(amData) ? amData : []);

      const rData = r.data?.data || r.data || [];
      setRoles(Array.isArray(rData) ? rData : []);
    } catch (err) {
      console.error(err);
      toast('Failed to load data.', 'error');
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, [token]);

  const handleCloseModal = () => { setEditModalOpen(false); setCurrentUser(null); };

  // ── User actions ───────────────────────────────────────────────────────────
  const handleEditUser   = user => { setCurrentUser({ ...user }); setEditModalOpen(true); };
  const openDeleteUser   = user => setDeleteDialog({ open: true, type: 'user', id: user.userId, name: user.userName });

  const handleUpdateUser = async e => {
    e.preventDefault();
    if (!currentUser?.userId) return;
    try {
      await userApi.updateUser(currentUser.userId, currentUser, token);
      toast('User updated successfully.');
      handleCloseModal(); fetchData();
    } catch { toast('Failed to update user.', 'error'); }
  };

  const handleDeleteUser = async () => {
    try {
      await userApi.updateUser(deleteDialog.id, { isActive: false }, token);
      toast(`User "${deleteDialog.name}" deactivated.`);
      setDeleteDialog({ open: false, type: '', id: null, name: '' });
      fetchData();
    } catch { toast('Failed to deactivate user.', 'error'); }
  };

  // ── Department actions ─────────────────────────────────────────────────────
  const handleOpenDepartmentModal = (dep = null) => {
    setCurrentDepartment(dep || { departmentName: '', description: '', limit: 0, departmentCode: '' });
    setEditModalOpen(true);
  };

  const handleSaveDepartment = async e => {
    e.preventDefault();
    try {
      if (currentDepartment.departmentId) {
        await departmentApi.updateDepartment(currentDepartment.departmentId, currentDepartment, token);
        toast('Department updated.');
      } else {
        await departmentApi.createDepartment(currentDepartment, token);
        toast('Department created.');
      }
      handleCloseModal(); fetchData();
    } catch { toast('Failed to save department.', 'error'); }
  };

  const handleDeleteDepartment = async () => {
    try {
      await departmentApi.deleteDepartment(deleteDialog.id, token);
      toast(`Department "${deleteDialog.name}" deleted.`);
      setDeleteDialog({ open: false, type: '', id: null, name: '' });
      fetchData();
    } catch { toast('Failed to delete department.', 'error'); }
  };

  // ── Manager actions ────────────────────────────────────────────────────────
  const handleAssignManager = async e => {
    e.preventDefault();
    if (!selectedManagerId) return;
    try {
      await axiosInstance.post('/department-managers/assign',
        { departmentId: assignModal.departmentId, managerId: selectedManagerId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast('Manager assigned successfully.');
      setAssignModal({ open: false, departmentId: null, departmentName: '' });
      fetchData();
    } catch { toast('Failed to assign manager.', 'error'); }
  };

  const handleRemoveManager = async (departmentId, departmentName) => {
    try {
      await axiosInstance.delete(`/department-managers/${departmentId}/manager`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast(`Manager removed from "${departmentName}".`);
      fetchData();
    } catch { toast('Failed to remove manager.', 'error'); }
  };

  const confirmDelete = () => {
    if (deleteDialog.type === 'user')       handleDeleteUser();
    if (deleteDialog.type === 'department') handleDeleteDepartment();
  };

  // ── Derived ────────────────────────────────────────────────────────────────
  const getDeptName = deptId => departments.find(d => d.departmentId === deptId)?.departmentName || '—';
  const getUsersForDept   = deptId => users.filter(u => u.departmentId === deptId && (u.role || '').toLowerCase() === 'user');
  const getManagersForDept = deptId => users.filter(u => u.departmentId === deptId && (u.role || '').toLowerCase() === 'manager');

  const filteredUsers = users.filter(u => {
    const matchSearch = !userSearch || u.userName?.toLowerCase().includes(userSearch.toLowerCase()) || u.email?.toLowerCase().includes(userSearch.toLowerCase());
    const matchRole   = roleFilter === 'all' || (u.role || '').toLowerCase() === roleFilter;
    const matchDept   = deptFilter === 'all' || String(u.departmentId) === deptFilter;
    return matchSearch && matchRole && matchDept;
  });

  if (loading) return (
    <Box display="flex" flexDirection="column" justifyContent="center" alignItems="center" height="100vh" gap={2}>
      <CircularProgress size={48} thickness={4} />
      <Typography color="text.secondary">Loading dashboard…</Typography>
    </Box>
  );

  return (
    <Box sx={{ flexGrow: 1, bgcolor: '#F1F5F9', minHeight: '100vh' }}>

      {/* ── AppBar ─────────────────────────────────────────────────────────── */}
      <AppBar position="static" sx={{ bgcolor: '#1E3A5F', boxShadow: '0 2px 8px rgba(0,0,0,0.2)' }}>
        <Toolbar>
          <AdminPanelSettingsIcon sx={{ mr: 1.5 }} />
          <Typography variant="h6" fontWeight={700} sx={{ flexGrow: 1 }}>Admin Dashboard</Typography>
          <Typography variant="body2" sx={{ mr: 2, opacity: 0.8 }}>Welcome, {role}</Typography>
          <Button color="inherit" onClick={logoutUser} startIcon={<LogoutIcon />}
            sx={{ textTransform: 'none', fontWeight: 600, borderRadius: 2, border: '1px solid rgba(255,255,255,0.3)', px: 2 }}>
            Logout
          </Button>
        </Toolbar>
      </AppBar>

      <Container maxWidth="xl" sx={{ mt: 3, pb: 5 }}>

        {/* ── Tabs ─────────────────────────────────────────────────────────── */}
        <Paper elevation={0} sx={{ borderRadius: 3, overflow: 'hidden', boxShadow: '0 2px 12px rgba(0,0,0,0.07)', mb: 3 }}>
          <Tabs value={tabValue} onChange={(_, v) => setTabValue(v)} variant="fullWidth"
            sx={{
              bgcolor: '#fff',
              '& .MuiTab-root': { textTransform: 'none', fontWeight: 600, fontSize: '0.85rem', py: 1.5 },
              '& .Mui-selected': { color: '#1E3A5F' },
              '& .MuiTabs-indicator': { bgcolor: '#1E3A5F', height: 3 },
            }}>
            {TAB_LABELS.map((label, i) => (
              <Tab key={label} label={label} icon={TAB_ICONS[i]} iconPosition="start" />
            ))}
          </Tabs>
        </Paper>

        {/* ══════════════════════════════════════════════════════════════════
            Tab 0 — Users & Managers (flat table)
        ══════════════════════════════════════════════════════════════════ */}
        <TabPanel value={tabValue} index={0}>

          {/* Top bar */}
          <Box display="flex" justifyContent="space-between" alignItems="center" mb={2.5}>
            <Typography variant="h5" fontWeight={700} color="#1E293B">Users & Managers</Typography>
            <Button variant="contained" startIcon={<PersonAddIcon />}
              onClick={() => setRegisterModalOpen(true)}
              sx={{ bgcolor: '#1E3A5F', '&:hover': { bgcolor: '#253F6B' }, borderRadius: 2, textTransform: 'none', fontWeight: 600 }}>
              Register New User
            </Button>
          </Box>

          {/* Filters row */}
          <Paper elevation={0} sx={{ p: 2, mb: 2, borderRadius: 2, border: '1px solid #E2E8F0', bgcolor: '#fff', display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
            <TextField
              size="small" placeholder="Search name or email…"
              value={userSearch} onChange={e => setUserSearch(e.target.value)}
              sx={{ minWidth: 220 }}
            />
            <FormControl size="small" sx={{ minWidth: 140 }}>
              <InputLabel>Role</InputLabel>
              <Select value={roleFilter} label="Role" onChange={e => setRoleFilter(e.target.value)}>
                <MenuItem value="all">All roles</MenuItem>
                <MenuItem value="admin">Admin</MenuItem>
                <MenuItem value="manager">Manager</MenuItem>
                <MenuItem value="user">User</MenuItem>
              </Select>
            </FormControl>
            <FormControl size="small" sx={{ minWidth: 180 }}>
              <InputLabel>Department</InputLabel>
              <Select value={deptFilter} label="Department" onChange={e => setDeptFilter(e.target.value)}>
                <MenuItem value="all">All departments</MenuItem>
                {departments.map(d => (
                  <MenuItem key={d.departmentId} value={String(d.departmentId)}>{d.departmentName}</MenuItem>
                ))}
              </Select>
            </FormControl>
            <Chip
              label={`${filteredUsers.length} result${filteredUsers.length !== 1 ? 's' : ''}`}
              size="small" sx={{ bgcolor: '#F1F5F9', color: '#475569', fontWeight: 600, ml: 'auto' }}
            />
          </Paper>

          {/* Table */}
          <Paper sx={{ borderRadius: 3, overflow: 'hidden', boxShadow: '0 2px 12px rgba(0,0,0,0.07)' }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  {['#', 'User', 'Email', 'Role', 'Department', 'Actions'].map(h => (
                    <TableCell key={h} sx={thSx}>{h}</TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredUsers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 4, color: '#94A3B8' }}>No users found.</TableCell>
                  </TableRow>
                ) : filteredUsers.map((u, i) => {
                  const rc = roleChip(u.role);
                  return (
                    <TableRow key={u.userId} sx={rowSx(i)}>
                      <TableCell sx={{ ...tdSx, color: '#94A3B8', width: 40 }}>{i + 1}</TableCell>

                      {/* User cell */}
                      <TableCell sx={tdSx}>
                        <Box display="flex" alignItems="center" gap={1.5}>
                          <Avatar sx={{ width: 30, height: 30, fontSize: '0.75rem', bgcolor: '#1E3A5F' }}>
                            {u.userName?.[0]?.toUpperCase()}
                          </Avatar>
                          <Typography fontSize="0.82rem" fontWeight={600}>{u.userName}</Typography>
                        </Box>
                      </TableCell>

                      <TableCell sx={{ ...tdSx, color: '#475569' }}>{u.email}</TableCell>

                      {/* Role chip */}
                      <TableCell sx={tdSx}>
                        <Chip label={u.role || 'N/A'} size="small"
                          sx={{ bgcolor: rc.bg, color: rc.color, fontWeight: 600, fontSize: '0.7rem', textTransform: 'capitalize' }} />
                      </TableCell>

                      {/* Department */}
                      <TableCell sx={tdSx}>
                        {u.departmentId
                          ? <Chip label={getDeptName(u.departmentId)} size="small"
                              sx={{ bgcolor: '#F1F5F9', color: '#1E3A5F', fontWeight: 600, fontSize: '0.7rem' }} />
                          : <Typography fontSize="0.75rem" color="text.secondary">—</Typography>
                        }
                      </TableCell>

                      {/* Actions */}
                      <TableCell sx={tdSx}>
                        <Stack direction="row" spacing={0.5}>
                          <Tooltip title="Edit">
                            <IconButton size="small" onClick={() => handleEditUser(u)}
                              sx={{ color: '#2563EB', '&:hover': { bgcolor: '#DBEAFE' } }}>
                              <EditIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Deactivate">
                            <IconButton size="small" onClick={() => openDeleteUser(u)}
                              sx={{ color: '#DC2626', '&:hover': { bgcolor: '#FEE2E2' } }}>
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </Stack>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Paper>
        </TabPanel>

        {/* ══════════════════════════════════════════════════════════════════
            Tab 1 — Departments
        ══════════════════════════════════════════════════════════════════ */}
        <TabPanel value={tabValue} index={1}>
          <Box display="flex" justifyContent="space-between" alignItems="center" mb={2.5}>
            <Typography variant="h5" fontWeight={700} color="#1E293B">Department Management</Typography>
            <Button variant="contained" startIcon={<AddIcon />} onClick={() => handleOpenDepartmentModal()}
              sx={{ bgcolor: '#1E3A5F', '&:hover': { bgcolor: '#253F6B' }, borderRadius: 2, textTransform: 'none', fontWeight: 600 }}>
              Add Department
            </Button>
          </Box>
          <Paper sx={{ borderRadius: 3, overflow: 'hidden', boxShadow: '0 2px 12px rgba(0,0,0,0.07)' }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  {['#', 'Code', 'Name', 'Budget Limit', 'Users', 'Managers', 'Actions'].map(h => (
                    <TableCell key={h} sx={thSx}>{h}</TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {departments.length === 0 ? (
                  <TableRow><TableCell colSpan={7} align="center" sx={{ py: 4, color: '#94A3B8' }}>No departments found.</TableCell></TableRow>
                ) : departments.map((dep, i) => (
                  <TableRow key={dep.departmentId} sx={rowSx(i)}>
                    <TableCell sx={{ ...tdSx, color: '#94A3B8', width: 40 }}>{i + 1}</TableCell>
                    <TableCell sx={{ ...tdSx, fontWeight: 600 }}>{dep.departmentCode}</TableCell>
                    <TableCell sx={tdSx}>{dep.departmentName}</TableCell>
                    <TableCell sx={{ ...tdSx, fontWeight: 600, color: '#1E40AF' }}>
                      {formatINR(dep.limit ?? dep.limit_amount ?? 0)}
                    </TableCell>
                    <TableCell sx={tdSx}>
                      <Chip label={getUsersForDept(dep.departmentId).length} size="small"
                        sx={{ bgcolor: '#DBEAFE', color: '#1E40AF', fontWeight: 700, fontSize: '0.7rem' }} />
                    </TableCell>
                    <TableCell sx={tdSx}>
                      <Chip label={getManagersForDept(dep.departmentId).length} size="small"
                        sx={{ bgcolor: '#DCFCE7', color: '#166534', fontWeight: 700, fontSize: '0.7rem' }} />
                    </TableCell>
                    <TableCell sx={tdSx}>
                      <Stack direction="row" spacing={0.5}>
                        <Tooltip title="Edit">
                          <IconButton size="small" onClick={() => handleOpenDepartmentModal(dep)}
                            sx={{ color: '#2563EB', '&:hover': { bgcolor: '#DBEAFE' } }}>
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Delete">
                          <IconButton size="small"
                            onClick={() => setDeleteDialog({ open: true, type: 'department', id: dep.departmentId, name: dep.departmentName })}
                            sx={{ color: '#DC2626', '&:hover': { bgcolor: '#FEE2E2' } }}>
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Paper>
        </TabPanel>

        {/* ══════════════════════════════════════════════════════════════════
            Tab 2 — Assign Managers
        ══════════════════════════════════════════════════════════════════ */}
        <TabPanel value={tabValue} index={2}>
          <Box display="flex" justifyContent="space-between" alignItems="center" mb={2.5}>
            <Typography variant="h5" fontWeight={700} color="#1E293B">Department Manager Assignment</Typography>
          </Box>
          <Paper sx={{ borderRadius: 3, overflow: 'hidden', boxShadow: '0 2px 12px rgba(0,0,0,0.07)' }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  {['#', 'Department', 'Code', 'Current Manager', 'Email', 'Actions'].map(h => (
                    <TableCell key={h} sx={thSx}>{h}</TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {managers.length === 0 ? (
                  <TableRow><TableCell colSpan={6} align="center" sx={{ py: 4, color: '#94A3B8' }}>No data found.</TableCell></TableRow>
                ) : managers.map((m, i) => (
                  <TableRow key={m.department_id} sx={rowSx(i)}>
                    <TableCell sx={{ ...tdSx, color: '#94A3B8', width: 40 }}>{i + 1}</TableCell>
                    <TableCell sx={{ ...tdSx, fontWeight: 600 }}>{m.department_name}</TableCell>
                    <TableCell sx={tdSx}>{m.department_code}</TableCell>
                    <TableCell sx={tdSx}>
                      {m.user_name
                        ? <Box display="flex" alignItems="center" gap={1}>
                            <Avatar sx={{ width: 26, height: 26, fontSize: '0.7rem', bgcolor: '#1E3A5F' }}>
                              {m.user_name[0]?.toUpperCase()}
                            </Avatar>
                            <Typography fontSize="0.82rem" fontWeight={600}>{m.user_name}</Typography>
                          </Box>
                        : <Chip label="Unassigned" size="small" sx={{ bgcolor: '#FEF9C3', color: '#854D0E', fontWeight: 600, fontSize: '0.7rem' }} />
                      }
                    </TableCell>
                    <TableCell sx={tdSx}>{m.email || '—'}</TableCell>
                    <TableCell sx={tdSx}>
                      <Stack direction="row" spacing={0.5}>
                        <Tooltip title="Assign / Change Manager">
                          <IconButton size="small"
                            onClick={() => { setAssignModal({ open: true, departmentId: m.department_id, departmentName: m.department_name }); setSelectedManagerId(''); }}
                            sx={{ color: '#2563EB', '&:hover': { bgcolor: '#DBEAFE' } }}>
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        {m.user_name && (
                          <Tooltip title="Remove Manager">
                            <IconButton size="small"
                              onClick={() => handleRemoveManager(m.department_id, m.department_name)}
                              sx={{ color: '#DC2626', '&:hover': { bgcolor: '#FEE2E2' } }}>
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Paper>
        </TabPanel>
      </Container>

      {/* ── Register User Modal ───────────────────────────────────────────── */}
      <Modal open={registerModalOpen} onClose={() => setRegisterModalOpen(false)}>
        <Box sx={{
          p: 4, bgcolor: 'background.paper', borderRadius: 3,
          position: 'absolute', top: '50%', left: '50%',
          transform: 'translate(-50%,-50%)', width: { xs: '90%', sm: 520 },
          maxHeight: '90vh', overflowY: 'auto', boxShadow: 24,
        }}>
          <RegisterPage
            onClose={() => setRegisterModalOpen(false)}
            onSubmitSuccess={() => { setRegisterModalOpen(false); fetchData(); toast('User registered successfully!'); }}
          />
        </Box>
      </Modal>

      {/* ── Edit User Modal ───────────────────────────────────────────────── */}
      {currentUser && (
        <FormModal open={editModalOpen} onClose={handleCloseModal} title="Edit User">
          <Box component="form" onSubmit={handleUpdateUser} sx={{ mt: 1 }}>
            <TextField fullWidth label="User Name" value={currentUser.userName || ''} disabled sx={{ mb: 2 }} size="small" />
            <TextField fullWidth label="Email"     value={currentUser.email    || ''} disabled sx={{ mb: 2 }} size="small" />
            <FormControl fullWidth sx={{ mb: 2 }} size="small">
              <InputLabel>Role</InputLabel>
              <Select value={currentUser.roleId || ''} label="Role"
                onChange={e => setCurrentUser({ ...currentUser, roleId: e.target.value })}>
                {roles.map(r => <MenuItem key={r.role_id || r.roleId} value={r.role_id || r.roleId}>{r.role_name || r.roleName}</MenuItem>)}
              </Select>
            </FormControl>
            <FormControl fullWidth sx={{ mb: 2 }} size="small">
              <InputLabel>Department</InputLabel>
              <Select value={currentUser.departmentId || ''} label="Department"
                onChange={e => setCurrentUser({ ...currentUser, departmentId: e.target.value || null })}>
                <MenuItem value=""><em>None</em></MenuItem>
                {departments.map(d => <MenuItem key={d.departmentId} value={d.departmentId}>{d.departmentName}</MenuItem>)}
              </Select>
            </FormControl>
            <Box display="flex" justifyContent="flex-end" gap={1} mt={2}>
              <Button onClick={handleCloseModal} variant="outlined">Cancel</Button>
              <Button type="submit" variant="contained" sx={{ bgcolor: '#1E3A5F', '&:hover': { bgcolor: '#253F6B' } }}>Save</Button>
            </Box>
          </Box>
        </FormModal>
      )}

      {/* ── Edit / Add Department Modal ───────────────────────────────────── */}
      {tabValue === 1 && (
        <FormModal open={editModalOpen && !currentUser} onClose={handleCloseModal}
          title={currentDepartment.departmentId ? 'Edit Department' : 'Add Department'}>
          <Box component="form" onSubmit={handleSaveDepartment} sx={{ mt: 1 }}>
            <TextField fullWidth required size="small" label="Code"
              value={currentDepartment.departmentCode || ''}
              onChange={e => setCurrentDepartment({ ...currentDepartment, departmentCode: e.target.value })}
              sx={{ mb: 2 }} />
            <TextField fullWidth required size="small" label="Name"
              value={currentDepartment.departmentName || ''}
              onChange={e => setCurrentDepartment({ ...currentDepartment, departmentName: e.target.value })}
              sx={{ mb: 2 }} />
            <TextField fullWidth size="small" label="Budget Limit (₹)" type="number"
              value={currentDepartment.limit ?? currentDepartment.limit_amount ?? ''}
              onChange={e => setCurrentDepartment({ ...currentDepartment, limit: e.target.value, limit_amount: e.target.value })}
              sx={{ mb: 2 }} />
            <Box display="flex" justifyContent="flex-end" gap={1} mt={1}>
              <Button onClick={handleCloseModal} variant="outlined">Cancel</Button>
              <Button type="submit" variant="contained" sx={{ bgcolor: '#1E3A5F', '&:hover': { bgcolor: '#253F6B' } }}>Save</Button>
            </Box>
          </Box>
        </FormModal>
      )}

      {/* ── Assign Manager Modal ──────────────────────────────────────────── */}
      <FormModal open={assignModal.open}
        onClose={() => setAssignModal({ open: false, departmentId: null, departmentName: '' })}
        title={`Assign Manager — ${assignModal.departmentName}`}>
        <Box component="form" onSubmit={handleAssignManager} sx={{ mt: 1 }}>
          <FormControl fullWidth size="small" sx={{ mb: 2 }}>
            <InputLabel>Select Manager</InputLabel>
            <Select value={selectedManagerId} label="Select Manager" onChange={e => setSelectedManagerId(e.target.value)}>
              {availableMgrs.length === 0
                ? <MenuItem disabled>No managers available</MenuItem>
                : availableMgrs.map(m => (
                    <MenuItem key={m.user_id} value={m.user_id}>
                      {m.user_name}{m.managed_department ? ` (currently: ${m.managed_department})` : ''}
                    </MenuItem>
                  ))
              }
            </Select>
          </FormControl>
          <Box display="flex" justifyContent="flex-end" gap={1} mt={1}>
            <Button onClick={() => setAssignModal({ open: false, departmentId: null, departmentName: '' })} variant="outlined">Cancel</Button>
            <Button type="submit" variant="contained" disabled={!selectedManagerId}
              sx={{ bgcolor: '#1E3A5F', '&:hover': { bgcolor: '#253F6B' } }}>Assign</Button>
          </Box>
        </Box>
      </FormModal>

      {/* ── Delete Confirm Dialog ─────────────────────────────────────────── */}
      <Dialog open={deleteDialog.open}
        onClose={() => setDeleteDialog({ open: false, type: '', id: null, name: '' })}
        PaperProps={{ sx: { borderRadius: 3 } }}>
        <DialogTitle sx={{ bgcolor: '#FEF2F2', color: '#DC2626', fontWeight: 700 }}>Confirm Delete</DialogTitle>
        <DialogContent dividers>
          <DialogContentText>
            Are you sure you want to delete <strong>"{deleteDialog.name}"</strong>? This cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDeleteDialog({ open: false, type: '', id: null, name: '' })} variant="outlined">Cancel</Button>
          <Button onClick={confirmDelete} variant="contained" color="error">Yes, Delete</Button>
        </DialogActions>
      </Dialog>

      {/* ── Snackbar ──────────────────────────────────────────────────────── */}
      <Snackbar open={snack.open} autoHideDuration={4000}
        onClose={() => setSnack(s => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}>
        <Alert severity={snack.severity} variant="filled"
          onClose={() => setSnack(s => ({ ...s, open: false }))}
          sx={{ borderRadius: 2, fontWeight: 600 }}>
          {snack.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}