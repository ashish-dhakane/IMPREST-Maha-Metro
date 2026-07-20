import logo from '../logo.png';
import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from "react-router-dom";
import socket from "../socket/socket";
import {
  AppBar, Toolbar, IconButton, Typography, Box, CssBaseline, Button,
  List, ListItem, ListItemIcon, ListItemButton, ListItemText,
  Drawer, Divider, Snackbar, Alert, useTheme, Stack, Badge,
  Avatar, Popper, Grow, Paper, ClickAwayListener, Chip, Grid,
  Card, CardContent,
} from '@mui/material';
import NotificationBell from "./NotificationBell";
import MenuIcon from '@mui/icons-material/Menu';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import HomeIcon from '@mui/icons-material/Home';
import AssignmentIcon from '@mui/icons-material/Assignment';
import FolderOpenIcon from '@mui/icons-material/FolderOpen';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import EmailIcon from '@mui/icons-material/Email';
import ExitToAppIcon from '@mui/icons-material/ExitToApp';
import InboxIcon from '@mui/icons-material/Inbox';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import PersonIcon from '@mui/icons-material/Person';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import departmentApi from "../api/departmentApi";
import expenseApi from '../api/expenseApi';
import DashboardCharts from '../components/DashboardCharts';
import ImprestEditForm from '../components/ImprestEditForm';
import ImprestForm from '../components/ImprestForm';
import MonthlyApprovalSummary from '../components/MonthlyApprovalSummary';
import ApprovalTable from '../components/ApprovalTable';
import ManagerApprovalTable from './ManagerComponents/ManagerApprovalTable';
import ManagerMonthlyApprovalSummary from './ManagerComponents/ManagerMonthlyApprovalSummary';

// ── constants ─────────────────────────────────────────────────────────────────
const NAVY       = '#1E3A5F';
const NAVY_LIGHT = '#253F6B';
const COLLAPSED  = 68;
const EXPANDED   = 240;

// ── StatCard ──────────────────────────────────────────────────────────────────
const StatCard = ({ title, value, icon, bg, iconColor, onClick }) => (
  <Card onClick={onClick} sx={{
    cursor: onClick ? 'pointer' : 'default',
    bgcolor: bg, color: '#fff', borderRadius: 2,
    boxShadow: '0 4px 14px rgba(0,0,0,0.10)',
    transition: 'transform 0.15s, box-shadow 0.15s',
    '&:hover': onClick ? { transform: 'translateY(-3px)', boxShadow: '0 8px 20px rgba(0,0,0,0.15)' } : {},
  }}>
    <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2, p: '20px !important' }}>
      <Box sx={{ bgcolor: 'rgba(255,255,255,0.18)', borderRadius: 2, p: 1.2, display: 'flex' }}>
        {React.cloneElement(icon, { sx: { fontSize: 30, color: iconColor || '#fff' } })}
      </Box>
      <Box>
        <Typography variant="h4" fontWeight={700} lineHeight={1}>{value}</Typography>
        <Typography variant="body2" sx={{ opacity: 0.85, mt: 0.4 }}>{title}</Typography>
      </Box>
    </CardContent>
  </Card>
);

// ── ChartPlaceholder ──────────────────────────────────────────────────────────
const ChartPlaceholder = ({ title }) => (
  <Paper elevation={0} sx={{ p: 3, borderRadius: 3, border: '1px solid #E2E8F0', height: 350, display: 'flex', flexDirection: 'column' }}>
    <Typography variant="h6" fontWeight={700} color="#1E293B" mb={2}>{title}</Typography>
    <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: '#F8FAFC', borderRadius: 2 }}>
      <Typography color="text.secondary">No Expense Data Available for Charts</Typography>
    </Box>
  </Paper>
);

// ── Sidebar ───────────────────────────────────────────────────────────────────
const Sidebar = ({ user, logoutUser, open, expanded, onToggleMobile, onToggleDesktop, width,
  onDashboard, onForm, onList, onInbox, pendingCount }) => {
  const theme = useTheme();

  const items = [
    { text: 'Dashboard',          icon: <HomeIcon />,                   action: onDashboard },
    user?.role === 'manager' && {
      text: `Inbox${pendingCount > 0 ? ` (${pendingCount})` : ''}`,
      icon: <Badge badgeContent={pendingCount} color="error" max={99}><InboxIcon /></Badge>,
      action: onInbox,
    },
    { text: 'Create Imprest',     icon: <AssignmentIcon />,             action: onForm },
    { text: 'Imprest List',       icon: <FolderOpenIcon />,             action: onList },
    { text: 'Imprest Policy & SOP', icon: <AccountBalanceWalletIcon />, action: () => {} },
    { text: 'Note Format',        icon: <EmailIcon />,                  action: () => {} },
  ].filter(Boolean);

  const content = (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', py: 2 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: expanded ? 'space-between' : 'center', px: expanded ? 2 : 0, mb: 3 }}>
        {expanded && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <img src={logo} alt="Maha Metro" style={{ height: 36, width: 'auto', objectFit: 'contain' }} />
          </Box>
        )}
        {!expanded && (
          <img src={logo} alt="M" style={{ height: 32, width: 32, objectFit: 'contain' }} />
        )}
        {expanded && (
          <IconButton onClick={onToggleDesktop} sx={{ color: '#fff' }}>
            <ChevronLeftIcon />
          </IconButton>
        )}
        {!expanded && (
          <IconButton onClick={onToggleDesktop} sx={{ color: '#fff', mt: expanded ? 0 : 0 }}>
            <MenuIcon />
          </IconButton>
        )}
      </Box>

      <Divider sx={{ borderColor: 'rgba(255,255,255,0.12)', mb: 1 }} />

      {/* Nav items */}
      <List sx={{ flex: 1, px: 1 }}>
        {items.map((item, i) => (
          <ListItem key={i} disablePadding sx={{ mb: 0.5 }}>
            <ListItemButton onClick={item.action} sx={{
              borderRadius: 2, minHeight: 44,
              justifyContent: expanded ? 'initial' : 'center', px: expanded ? 2 : 1.5,
              color: '#E2E8F0',
              '&:hover': { bgcolor: 'rgba(255,255,255,0.1)' },
              '& .MuiListItemIcon-root': { color: '#E2E8F0', minWidth: 0, mr: expanded ? 2 : 'auto' },
            }}>
              <ListItemIcon>{item.icon}</ListItemIcon>
              {expanded && <ListItemText primary={item.text} primaryTypographyProps={{ fontSize: '0.88rem', fontWeight: 500 }} />}
            </ListItemButton>
          </ListItem>
        ))}
      </List>

      {/* User info + logout */}
      <Divider sx={{ borderColor: 'rgba(255,255,255,0.12)', mb: 1 }} />
      {expanded && (
        <Box sx={{ px: 2, py: 1, display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Avatar sx={{ bgcolor: '#3B82F6', width: 32, height: 32, fontSize: '0.8rem' }}>
            {user?.userName?.[0]?.toUpperCase() || 'U'}
          </Avatar>
          <Box minWidth={0}>
            <Typography fontSize="0.8rem" fontWeight={600} color="#fff" noWrap>{user?.userName || 'User'}</Typography>
            <Chip label={user?.role || 'User'} size="small" sx={{ bgcolor: 'rgba(255,255,255,0.15)', color: '#fff', fontSize: '0.65rem', height: 18, mt: 0.2 }} />
          </Box>
        </Box>
      )}
      <List sx={{ px: 1 }}>
        <ListItem disablePadding>
          <ListItemButton onClick={logoutUser} sx={{
            borderRadius: 2, minHeight: 44,
            justifyContent: expanded ? 'initial' : 'center', px: expanded ? 2 : 1.5,
            color: '#FCA5A5',
            '&:hover': { bgcolor: 'rgba(239,68,68,0.15)' },
            '& .MuiListItemIcon-root': { color: '#FCA5A5', minWidth: 0, mr: expanded ? 2 : 'auto' },
          }}>
            <ListItemIcon><ExitToAppIcon /></ListItemIcon>
            {expanded && <ListItemText primary="Logout" primaryTypographyProps={{ fontSize: '0.88rem', fontWeight: 600 }} />}
          </ListItemButton>
        </ListItem>
      </List>
    </Box>
  );

  return (
    <Box component="nav" sx={{ width: { sm: width }, flexShrink: { sm: 0 } }}>
      <Drawer variant="temporary" open={open} onClose={onToggleMobile} ModalProps={{ keepMounted: true }}
        sx={{ display: { xs: 'block', sm: 'none' }, '& .MuiDrawer-paper': { width: EXPANDED, bgcolor: NAVY, borderRight: 'none' } }}>
        {content}
      </Drawer>
      <Drawer variant="permanent" open sx={{
        display: { xs: 'none', sm: 'block' }, width,
        '& .MuiDrawer-paper': {
          width, bgcolor: NAVY, borderRight: 'none', position: 'fixed', height: '100%',
          transition: theme.transitions.create('width', { easing: theme.transitions.easing.sharp, duration: 200 }),
          overflowX: 'hidden',
        },
      }}>
        {content}
      </Drawer>
    </Box>
  );
};

// ── Main Component ────────────────────────────────────────────────────────────
const UserHomePage = () => {
  const { user, logoutUser } = useAuth();
  const navigate = useNavigate();
  const theme = useTheme();
  const location = useLocation();

  const [view,              setView]              = useState('Dashboard');
  const [selectedMonthData, setSelectedMonthData] = useState(null);
  const [selectedMonthEdit, setSelectedMonthEdit] = useState(null);
  const [imprestToEdit,     setImprestToEdit]     = useState(null);
  const [refreshKey,        setRefreshKey]        = useState(0);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [expanded,   setExpanded]   = useState(false);
  const drawerWidth = expanded ? EXPANDED : COLLAPSED;

  const [forwardedExpenses, setForwardedExpenses] = useState([]);
  const [pendingInboxCount, setPendingInboxCount] = useState(0);

  // stats
  const [approvedCount, setApprovedCount] = useState(0);
  const [rejectedCount, setRejectedCount] = useState(0);

  // snackbar
  const [snack, setSnack] = useState({ open: false, msg: '', sev: 'success' });
  const toast = (msg, sev = 'success') => setSnack({ open: true, msg, sev });

  // profile
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);

  // date
  const [dateStr, setDateStr] = useState('');
  useEffect(() => {
    const t = setInterval(() => {
      setDateStr(new Date().toLocaleString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' }));
    }, 1000);
    return () => clearInterval(t);
  }, []);

  // balance
  const [monthlyBalance,    setMonthlyBalance]    = useState(0);
  const [monthlyCashInHand, setMonthlyCashInHand] = useState(0);
  const [monthlyCashInBank, setMonthlyCashInBank] = useState(0);

  // fetch stats
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return;
    const fetch = async () => {
      try {
        const res = await expenseApi.getMyExpensesWithAttachments(token);
        const raw = res?.data ?? res;
const list = Array.isArray(raw) ? raw : Object.values(raw || {});
        setApprovedCount(list.filter(e => [3,4,8,9].includes(e.workflow_status) || (e.status||'').toLowerCase() === 'approved').length);
        setRejectedCount(list.filter(e => [5,10].includes(e.workflow_status) || ['rejected','correction needed'].includes((e.status||'').toLowerCase())).length);
      } catch (e) { console.error(e); }
    };
    fetch();
  }, [refreshKey]);

  // fetch dashboard data
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return;
    const fetch = async () => {
      try {
        if (user?.role === 'manager') {
          const fwd = await expenseApi.getExpensesForwardedToMe(token);
          setForwardedExpenses(fwd);
          setPendingInboxCount(fwd.length);
        }
      } catch (e) { console.error(e); }
    };
    fetch();
  }, [user]);

  // monthly balance
  useEffect(() => {
    const token = localStorage.getItem('token');
    const deptId = user?.departmentId;
    if (!token || !deptId) return;
    const now = new Date();
    expenseApi.getMonthlyBalance(deptId, now.getFullYear(), now.getMonth() + 1, token).then(d => {
      const h = Number(d?.cashInHand) || 0, b = Number(d?.cashInBank) || 0;
      setMonthlyCashInHand(h); setMonthlyCashInBank(b); setMonthlyBalance(h + b);
    }).catch(() => {});
  }, [user?.departmentId]);

  // socket
  useEffect(() => {
    const stored = JSON.parse(localStorage.getItem('user'));
    if (stored?.userId) socket.emit('join', stored.userId);
    socket.on('new_notification', d => { if (user?.role === 'manager') setPendingInboxCount(p => p + 1); });
    socket.on('expense_status_updated', () => setRefreshKey(p => p + 1));
    return () => { socket.off('new_notification'); socket.off('expense_status_updated'); };
  }, []);

  useEffect(() => { if (location.state?.openExpenseId) setView('ImprestList'); }, [location.state]);

  // navigation helpers
  const goHome    = () => { setView('Dashboard'); setSelectedMonthData(null); setImprestToEdit(null); };
  const goForm    = async () => {
    const token = localStorage.getItem('token');
    if (token) {
      try {
        const r = await expenseApi.checkMySubmission(token);
        if (r.hasDraft && r.draftBatchId) { setSelectedMonthEdit({ batchId: r.draftBatchId }); setView('EditImprestForm'); return; }
        if (r.alreadySubmitted) { toast('You have already submitted an Imprest for this month.', 'warning'); return; }
      } catch (e) {}
    }
    setView('ImprestForm');
  };
  const goList    = () => { setSelectedMonthData(null); setView('ImprestList'); };
  const goInbox   = () => { setSelectedMonthData(null); setImprestToEdit(null); setView('InboxList'); };

  const handleViewMonth = d => { setSelectedMonthData(d); setView('DetailedList'); };
  const handleEditMonth = d => { setSelectedMonthEdit(d); setView('EditImprestForm'); };
  const handleEditItem  = d => { setImprestToEdit(d); setView('EditImprest'); };
  const handleSuccess   = () => { goHome(); toast('Imprest submitted successfully!'); setRefreshKey(p => p + 1); };

  // content
  const renderContent = () => {
    if (view === 'InboxList') return (
      <ManagerApprovalTable initialMonthData={{ expenses: forwardedExpenses, month: 'Pending Approvals' }}
        onBackClick={goHome} cardTitle={`Inbox (${forwardedExpenses.length})`} onEditImprest={handleEditItem}
        isApprovalView onRequestsUpdated={l => { setForwardedExpenses(l); setPendingInboxCount(l.length); }} />
    );
    if (view === 'EditImprest' && imprestToEdit) return (
      <ImprestForm onBack={goList} onSubmitSuccess={handleSuccess} initialData={imprestToEdit} isEditing />
    );
    if (view === 'ImprestForm') return (
      <ImprestForm onBack={goHome} onSubmitSuccess={handleSuccess}
        onOpenDraft={batchId => handleEditMonth({ batchId })}
        balance={monthlyBalance} cashInHand={monthlyCashInHand} cashInBank={monthlyCashInBank} />
    );
    if (view === 'ImprestList') return user?.role === 'manager'
      ? <ManagerMonthlyApprovalSummary onBackClick={goHome} cardTitle="Imprest List" onViewMonth={handleViewMonth} onEditMonth={handleEditMonth} />
      : <MonthlyApprovalSummary onBackClick={goHome} cardTitle="Imprest List" onViewMonth={handleViewMonth} onEditMonth={handleEditMonth} />;
    if (view === 'DetailedList' && selectedMonthData) return user?.role === 'manager'
      ? <ManagerApprovalTable initialMonthData={selectedMonthData} onBackClick={goList} cardTitle={`Expenses for ${selectedMonthData.month}`} onEditImprest={handleEditItem} />
      : <ApprovalTable initialMonthData={selectedMonthData} onBackClick={goList} cardTitle={`Expenses for ${selectedMonthData.month}`} onEditImprest={handleEditItem} />;
    if (view === 'EditImprestForm' && selectedMonthEdit) return (
      <ImprestEditForm onBack={goList} onSubmitSuccess={handleSuccess} initialData={selectedMonthEdit} isEditing />
    );

    // Dashboard
    const isManager = user?.role?.toLowerCase() === 'manager';
    return (
      <>
        <Box sx={{ mb: 3 }}>
          <Typography variant="h5" fontWeight={700} color="#1E293B">
            Welcome, {user?.userName || 'User'}
          </Typography>
          <Typography variant="body2" color="text.secondary" mt={0.5}>
            {new Date().toLocaleString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </Typography>
        </Box>

        <Grid container spacing={2.5} mb={3}>
          {isManager && (
            <Grid item xs={12} sm={6} md={3}>
              <StatCard title="Inbox" value={pendingInboxCount} icon={<InboxIcon />} bg="#7C3AED" onClick={goInbox} />
            </Grid>
          )}
          {isManager && (
            <Grid item xs={12} sm={6} md={3}>
              <StatCard title="Pending Approvals" value={pendingInboxCount} icon={<AssignmentIcon />} bg="#F97316" />
            </Grid>
          )}
          {!isManager && (
            <Grid item xs={12} sm={6} md={3}>
              <StatCard title="Inbox" value={0} icon={<InboxIcon />} bg="#7C3AED" onClick={goList} />
            </Grid>
          )}
          {!isManager && (
            <Grid item xs={12} sm={6} md={3}>
              <StatCard title="Imprest to be Approved" value={0} icon={<AssignmentIcon />} bg="#F97316" />
            </Grid>
          )}
          <Grid item xs={12} sm={6} md={3}>
            <StatCard title="Requests Accepted" value={approvedCount} icon={<CheckCircleOutlineIcon />} bg="#16A34A" />
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <StatCard title="Requests Rejected" value={rejectedCount} icon={<CancelOutlinedIcon />} bg="#DC2626" />
          </Grid>
        </Grid>

        <Grid container spacing={3}>
          <Grid item xs={12} md={6}><ChartPlaceholder title={`Annual Expense Summary (${new Date().getFullYear()})`} /></Grid>
          <Grid item xs={12} md={6}><ChartPlaceholder title="Pending Expense Count Over Time" /></Grid>
        </Grid>
      </>
    );
  };

  const viewTitle = {
    Dashboard: 'Dashboard', ImprestForm: 'Create Imprest', EditImprest: 'Edit Imprest',
    ImprestList: 'Imprest List', DetailedList: 'Expense Details',
    InboxList: `Inbox (${forwardedExpenses.length})`, EditImprestForm: 'Edit Imprest',
  }[view] || 'Dashboard';

  return (
    <Box sx={{ display: 'flex', bgcolor: '#F1F5F9', minHeight: '100vh' }}>
      <CssBaseline />

      {/* AppBar */}
      <AppBar position="fixed" elevation={0} sx={{
        bgcolor: NAVY, zIndex: theme.zIndex.drawer + 1,
        width: { sm: `calc(100% - ${drawerWidth}px)` },
        ml: { sm: `${drawerWidth}px` },
        transition: theme.transitions.create(['width', 'margin'], { duration: 200 }),
        boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
      }}>
        <Toolbar>
          <IconButton color="inherit" onClick={() => setMobileOpen(o => !o)} sx={{ mr: 2, display: { sm: 'none' } }}>
            <MenuIcon />
          </IconButton>
          <Typography variant="h6" fontWeight={700} sx={{ flexGrow: 1 }}>{viewTitle}</Typography>
          <Typography variant="body2" sx={{ mr: 2, opacity: 0.8, display: { xs: 'none', md: 'block' } }}>{dateStr}</Typography>
          <Box display="flex" alignItems="center" gap={1}>
            <NotificationBell onInboxClick={user?.role === 'manager' ? goInbox : null} />
            <IconButton ref={profileRef} onClick={() => setProfileOpen(o => !o)} sx={{ p: 0 }}>
              <Avatar sx={{ bgcolor: '#3B82F6', width: 34, height: 34, fontSize: '0.85rem' }}>
                {user?.userName?.[0]?.toUpperCase() || 'U'}
              </Avatar>
            </IconButton>
          </Box>
        </Toolbar>
      </AppBar>

      {/* Sidebar */}
      <Sidebar user={user} logoutUser={logoutUser}
        open={mobileOpen} expanded={expanded}
        onToggleMobile={() => setMobileOpen(o => !o)}
        onToggleDesktop={() => setExpanded(o => !o)}
        width={drawerWidth}
        onDashboard={goHome} onForm={goForm} onList={goList} onInbox={goInbox}
        pendingCount={pendingInboxCount}
      />

      {/* Main */}
      <Box component="main" sx={{ flexGrow: 1, p: 3, pt: 11 }}>
        {renderContent()}
      </Box>

      {/* Profile popper */}
      <Popper open={profileOpen} anchorEl={profileRef.current} placement="bottom-end" transition disablePortal sx={{ zIndex: 3000 }}>
        {({ TransitionProps }) => (
          <Grow {...TransitionProps}>
            <Paper elevation={8} sx={{ minWidth: 220, borderRadius: 2, overflow: 'hidden' }}>
              <ClickAwayListener onClickAway={() => setProfileOpen(false)}>
                <Box>
                  <Box sx={{ p: 2, bgcolor: '#F1F5F9', display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <Avatar sx={{ bgcolor: NAVY, width: 38, height: 38 }}>
                      {user?.userName?.[0]?.toUpperCase() || 'U'}
                    </Avatar>
                    <Box>
                      <Typography variant="subtitle2" fontWeight={700}>{user?.userName || 'User'}</Typography>
                      <Typography variant="caption" color="text.secondary">{user?.role}</Typography>
                    </Box>
                  </Box>
                  <Divider />
                  <List dense sx={{ p: 0 }}>
                    <ListItemButton onClick={() => { setProfileOpen(false); logoutUser(); }}>
                      <ListItemIcon sx={{ minWidth: 32 }}><ExitToAppIcon color="error" fontSize="small" /></ListItemIcon>
                      <ListItemText primary="Logout" primaryTypographyProps={{ color: 'error', fontWeight: 700, fontSize: '0.85rem' }} />
                    </ListItemButton>
                  </List>
                </Box>
              </ClickAwayListener>
            </Paper>
          </Grow>
        )}
      </Popper>

      {/* Snackbar */}
      <Snackbar open={snack.open} autoHideDuration={5000} onClose={() => setSnack(s => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: 'top', horizontal: 'center' }}>
        <Alert severity={snack.sev} variant="filled" onClose={() => setSnack(s => ({ ...s, open: false }))}
          sx={{ borderRadius: 2, fontWeight: 600 }}>{snack.msg}</Alert>
      </Snackbar>
    </Box>
  );
};

export default UserHomePage;