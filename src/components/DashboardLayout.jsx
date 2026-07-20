import logo from '../logo.png';
import React, { useState, useEffect } from 'react';
import {
  Toolbar, IconButton, Typography,
  Box, CssBaseline, useTheme,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Avatar,
  Badge,
  Menu,
  MenuItem,
  styled,
} from '@mui/material';
import MuiAppBar from '@mui/material/AppBar';
import MuiDrawer from '@mui/material/Drawer';
import { useAuth } from '../contexts/AuthContext';

// Icons
import LogoutIcon from '@mui/icons-material/Logout';
import NotificationsIcon from '@mui/icons-material/Notifications';
import MenuIcon from '@mui/icons-material/Menu';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';

// Sidebar Icons
import DashboardIcon from '@mui/icons-material/Dashboard';
import BuildIcon from '@mui/icons-material/Build';
import SettingsEthernetIcon from '@mui/icons-material/SettingsEthernet';
import Inventory2Icon from '@mui/icons-material/Inventory2';
import BarChartIcon from '@mui/icons-material/BarChart';
import SecurityIcon from '@mui/icons-material/Security';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import BookIcon from '@mui/icons-material/Book';

// Content Components
import DashboardContent from './DashboardContent';
import ApprovalTable from './ApprovalTable';

// --- STYLING CONSTANTS ---
const drawerWidth = 260;
const collapsedDrawerWidth = 60;

const DARK_NAVY = '#1e3a5f';
const LIGHT_BLUE_ACTIVE = '#10567f';
const GOLD_ACCENT = '#ffc300';

const openedMixin = (theme) => ({
  width: drawerWidth,
  transition: theme.transitions.create('width', {
    easing: theme.transitions.easing.sharp,
    duration: theme.transitions.duration.enteringScreen,
  }),
  overflowX: 'hidden',
});

const closedMixin = (theme) => ({
  transition: theme.transitions.create('width', {
    easing: theme.transitions.easing.sharp,
    duration: theme.transitions.duration.leavingScreen,
  }),
  overflowX: 'hidden',
  width: collapsedDrawerWidth,
  [theme.breakpoints.up('sm')]: {
    width: collapsedDrawerWidth,
  },
});

const DrawerHeader = styled('div')(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  padding: theme.spacing(0, 1),
  ...theme.mixins.toolbar,
  justifyContent: 'center',
  minHeight: '64px !important',
}));

const StyledAppBar = styled(MuiAppBar, {
  shouldForwardProp: (prop) => prop !== 'open',
})(({ theme, open }) => ({
  zIndex: theme.zIndex.drawer + 1,
  marginLeft: open ? drawerWidth : collapsedDrawerWidth,
  width: `calc(100% - ${open ? drawerWidth : collapsedDrawerWidth}px)`,
  transition: theme.transitions.create(['width', 'margin'], {
    easing: theme.transitions.easing.sharp,
    duration: open
      ? theme.transitions.duration.enteringScreen
      : theme.transitions.duration.leavingScreen,
  }),
  backgroundColor: '#FFFFFF',
  color: DARK_NAVY,
  boxShadow: '0 2px 4px rgba(0,0,0,0.05)',
}));

const StyledDrawer = styled(MuiDrawer, {
  shouldForwardProp: (prop) => prop !== 'open',
})(({ theme, open }) => ({
  width: drawerWidth,
  flexShrink: 0,
  whiteSpace: 'nowrap',
  boxSizing: 'border-box',
  ...(open && {
    ...openedMixin(theme),
    '& .MuiDrawer-paper': openedMixin(theme),
  }),
  ...(!open && {
    ...closedMixin(theme),
    '& .MuiDrawer-paper': closedMixin(theme),
  }),
  '& .MuiDrawer-paper': {
    backgroundColor: DARK_NAVY,
    color: 'white',
    borderRight: 'none',
    overflowY: 'auto',
  },
}));

const StyledBadge = styled(Badge)(({ theme }) => ({
  '& .MuiBadge-badge': {
    backgroundColor: '#44b700',
    color: '#44b700',
    boxShadow: `0 0 0 2px ${theme.palette.background.paper}`,
  },
}));

const sidebarNavItems = [
  { text: 'O&M Dashboard',   icon: <DashboardIcon />,        route: 'dashboard'  },
  { text: 'Maintenance',     icon: <BuildIcon />,             route: 'maintenance'},
  { text: 'Operations',      icon: <SettingsEthernetIcon />,  route: 'operations' },
  { text: 'Inventory',       icon: <Inventory2Icon />,        route: 'inventory'  },
  { text: 'Reports',         icon: <BarChartIcon />,          route: 'reports'    },
  { text: 'Safety & Training', icon: <SecurityIcon />,        route: 'safety'     },
  { text: 'Site Index',      icon: <LocationOnIcon />,        route: 'siteindex'  },
  { text: 'Manual & SOP',    icon: <BookIcon />,              route: 'manual'     },
];

const DashboardLayout = () => {
  const theme = useTheme();
  const { user, logoutUser } = useAuth();

  const [open,              setOpen]              = useState(true);
  const [currentPage,       setCurrentPage]       = useState('dashboard');
  const [selectedCardTitle, setSelectedCardTitle] = useState('');
  const [anchorEl,          setAnchorEl]          = useState(null);
  const [currentDate,       setCurrentDate]       = useState(new Date());

  const userMenuOpen = Boolean(anchorEl);

  const handleDrawerOpen    = () => setOpen(true);
  const handleDrawerClose   = () => setOpen(false);
  const handleUserMenu      = (e) => setAnchorEl(e.currentTarget);
  const handleCloseUserMenu = () => setAnchorEl(null);
  const handleLogout        = () => { handleCloseUserMenu(); logoutUser(); };

  useEffect(() => {
    const timer = setInterval(() => setCurrentDate(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleCardClick     = (cardTitle) => { setSelectedCardTitle(cardTitle); setCurrentPage('approvalTable'); };
  const handleBackToDashboard = () => setCurrentPage('dashboard');

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: '#F1F5F9' }}>
      <CssBaseline />

      {/* ── AppBar ── */}
      <StyledAppBar position="fixed" open={open} elevation={0}>
        <Toolbar>
          <IconButton
            color="inherit"
            aria-label="open drawer"
            onClick={handleDrawerOpen}
            edge="start"
            sx={{ marginRight: 2, display: open ? 'none' : 'block' }}
          >
            <MenuIcon />
          </IconButton>

          <Typography variant="h5" noWrap component="div" sx={{ fontWeight: 'bold' }}>
            {currentPage === 'dashboard' ? 'Dashboard' : selectedCardTitle || 'Approval Pending List'}
          </Typography>

          <Box sx={{ flexGrow: 1 }} />

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Typography variant="body1" sx={{ color: '#475569', display: { xs: 'none', md: 'block' } }}>
              {currentDate.toLocaleString('en-US', {
                weekday: 'long', year: 'numeric', month: 'long',
                day: 'numeric', hour: '2-digit', minute: '2-digit',
              })}
            </Typography>

            <IconButton color="inherit" sx={{ bgcolor: '#F0F4F8', borderRadius: 2, p: 1 }}>
              <Badge badgeContent={4} color="error"><NotificationsIcon /></Badge>
            </IconButton>

            <IconButton onClick={handleUserMenu} sx={{ p: 0 }}>
              <StyledBadge overlap="circular" anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} variant="dot">
                <Avatar alt={user?.userName || 'User'} src="/static/images/avatar/1.jpg" />
              </StyledBadge>
            </IconButton>

            <Menu anchorEl={anchorEl} open={userMenuOpen} onClose={handleCloseUserMenu} sx={{ mt: '45px' }}>
              <MenuItem onClick={handleCloseUserMenu}>Profile</MenuItem>
              <MenuItem onClick={handleLogout}>
                <ListItemIcon><LogoutIcon fontSize="small" /></ListItemIcon>
                Logout
              </MenuItem>
            </Menu>
          </Box>
        </Toolbar>
      </StyledAppBar>

      {/* ── Sidebar ── */}
      <StyledDrawer
        variant="permanent"
        open={open}
        onMouseEnter={handleDrawerOpen}
        onMouseLeave={handleDrawerClose}
      >
        <DrawerHeader sx={{ justifyContent: open ? 'space-between' : 'center' }}>
          {/* Logo — expanded */}
          {open && (
            <Box sx={{ display: 'flex', alignItems: 'center', pl: 1 }}>
              <img
                src={logo}
                alt="Maha Metro"
                style={{ height: 40, width: 'auto', objectFit: 'contain' }}
              />
            </Box>
          )}

          {/* Logo — collapsed (icon only) */}
          {!open && (
            <img
              src={logo}
              alt="Maha Metro"
              style={{ height: 32, width: 32, objectFit: 'contain', cursor: 'pointer' }}
              onClick={handleDrawerOpen}
            />
          )}

          {/* Collapse button */}
          {open && (
            <IconButton onClick={handleDrawerClose} sx={{ color: 'white' }}>
              {theme.direction === 'rtl' ? <ChevronRightIcon /> : <ChevronLeftIcon />}
            </IconButton>
          )}
        </DrawerHeader>

        <List sx={{ mt: 2 }}>
          {sidebarNavItems.map((item) => (
            <ListItem
              key={item.text}
              disablePadding
              sx={{
                display: 'block',
                bgcolor: item.route === 'dashboard' ? LIGHT_BLUE_ACTIVE : 'transparent',
                borderLeft: item.route === 'dashboard' ? `4px solid ${GOLD_ACCENT}` : 'none',
                color: 'white',
                '&:hover': { bgcolor: LIGHT_BLUE_ACTIVE },
              }}
            >
              <ListItemButton
                title={item.text}
                sx={{ minHeight: 48, justifyContent: open ? 'initial' : 'center', px: 2.5 }}
              >
                <ListItemIcon
                  sx={{
                    minWidth: 0,
                    mr: open ? 3 : 'auto',
                    color: item.route === 'dashboard' ? GOLD_ACCENT : 'white',
                  }}
                >
                  {item.icon}
                </ListItemIcon>
                <ListItemText primary={item.text} sx={{ opacity: open ? 1 : 0 }} />
              </ListItemButton>
            </ListItem>
          ))}
        </List>
      </StyledDrawer>

      {/* ── Main Content ── */}
      <Box
        component="main"
        sx={{ flexGrow: 1, p: 3, display: 'flex', flexDirection: 'column', minHeight: '100vh' }}
      >
        <DrawerHeader />

        <Box sx={{ flexGrow: 1 }}>
          {currentPage === 'dashboard' ? (
            <DashboardContent handleCardClick={handleCardClick} userName={user?.userName} />
          ) : (
            <ApprovalTable onBackClick={handleBackToDashboard} cardTitle={selectedCardTitle} />
          )}
        </Box>

        <Box
          component="footer"
          sx={{ py: 2, mt: 4, textAlign: 'center', color: 'text.secondary', borderTop: '1px solid #E0E0E0' }}
        >
          <Typography variant="body2">
            © {new Date().getFullYear()} Maha Metro. All rights reserved.
          </Typography>
        </Box>
      </Box>
    </Box>
  );
};

export default DashboardLayout;