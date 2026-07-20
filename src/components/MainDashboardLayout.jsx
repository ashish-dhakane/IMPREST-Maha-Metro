import React, { useState } from 'react';
import {
  AppBar, Toolbar, IconButton, Typography,
  Drawer, List, ListItemButton, ListItemText,
  Box, CssBaseline, useMediaQuery, Button, Modal, Paper
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import LogoutIcon from '@mui/icons-material/Logout';
import DashboardIcon from '@mui/icons-material/Dashboard';
import ReceiptIcon from '@mui/icons-material/Receipt';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import ExpenseForm from '../components/ExpenseForm';
import DashboardCards from './DashboardCards';
import DashboardTable from './DashboardTable';
const drawerWidth = 240;

const DashboardLayout = ({ children }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [expenseOpen, setExpenseOpen] = useState(false);
  const isDesktop = useMediaQuery('(min-width:600px)');
  const navigate = useNavigate();
  const { logoutUser } = useAuth();

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const drawer = (
    <Box 
    sx={{ width: drawerWidth,
      // bgcolor: '#1e293b',
      color: 'white',
      background: 'linear-gradient(to bottom, #6366f1 , #a78bfa)', // darker purple shades
      color: 'white',
      height: '100%' }}
    
    >
      <Toolbar />
      <List>
        <ListItemButton
          onClick={() => navigate('/dashboard')}
       sx={{
    '&:hover': {
      bgcolor: 'rgba(255,255,255,0.1)', // subtle white overlay on hover
    },
  }}
        >
          <DashboardIcon sx={{ mr: 2 }} />
          <ListItemText primary="Dashboard" />
        </ListItemButton>
        <ListItemButton
          onClick={() => setExpenseOpen(true)}
      sx={{
    '&:hover': {
      bgcolor: 'rgba(255,255,255,0.1)', // subtle white overlay on hover
    },
  }}
        >
          <ReceiptIcon sx={{ mr: 2 }} />
          <ListItemText primary="Expense" />
        </ListItemButton>
      </List>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <CssBaseline />

      {/* Top App Bar */}
      <AppBar
        position="fixed"
        elevation={1}
        sx={{
          zIndex: (theme) => theme.zIndex.drawer + 1,
            bgcolor: 'transparent',
            background: 'linear-gradient(to right, #a78bfa, #6366f1)',
            color: 'white',
            transition: 'background 0.3s ease-in-out',
          '&:hover': {
          background: 'linear-gradient(to right, #6366f1, #a78bfa )', // slightly deeper blue
          }
        }}
      >
        <Toolbar sx={{ justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            {!isDesktop && (
              <IconButton color="inherit" edge="start" onClick={handleDrawerToggle} sx={{ mr: 2 }}>
                <MenuIcon />
              </IconButton>
            )}
            <Typography variant="h6" fontWeight="bold">
              Imprest App
            </Typography>
          </Box>
          <Button color="inherit" onClick={logoutUser} startIcon={<LogoutIcon />}>
            Logout
          </Button>
        </Toolbar>
      </AppBar>

      {/* Sidebar Drawer */}
      <Box component="nav" sx={{ flexShrink: 0 }}>
        {isDesktop ? (
          <Drawer
            variant="permanent"
            open
            sx={{
              '& .MuiDrawer-paper': {
                width: drawerWidth,
                boxSizing: 'border-box',
                background: 'linear-gradient(to right, #7c3aed, #5b21b6)', // brighter purple shades
                color: 'white',
              },
            }}
          >
            {drawer}
          </Drawer>
        ) : (
          <Drawer
            variant="temporary"
            open={mobileOpen}
            onClose={handleDrawerToggle}
            ModalProps={{ keepMounted: true }}
            sx={{
              '& .MuiDrawer-paper': {
                width: drawerWidth,
                boxSizing: 'border-box',
                bgcolor: '#1e293b',
                color: 'white',
              },
            }}
          >
            {drawer}
          </Drawer>
        )}
      </Box>

      {/* Main Content */}
      {/* <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: { xs: 2, sm: 3 },
          width: { sm: `calc(100% - ${drawerWidth}px)` },
          ml: { sm: `${drawerWidth}px` },
          // bgcolor: '#f3f4f6',
          bgcolor:'#edf4ff',
          minHeight: 'calc(100vh - 64px - 64px)',
        }}
      > */}
      <Box
  component="main"
  sx={{
    flexGrow: 1,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'auto',
    p: { xs: 2, sm: 3 },
    width: { sm: `calc(100% - ${drawerWidth}px)` },
    ml: { sm: `${drawerWidth}px` },
    // bgcolor: '#edf4ff',
    // bgcolor: '#fef9f3', // soft peach tone
      background: 'linear-gradient(to bottom right, #e0f2fe, #f3e8ff)',

  }}
>

        <Toolbar />
        {/* {children} */}
  <Box sx={{ flexGrow: 1, overflowY: 'auto' }}>
    <DashboardCards />
    <DashboardTable />
  </Box>
      </Box>

      {/* Footer */}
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

      {/* Expense Modal */}
      <Modal open={expenseOpen} onClose={() => setExpenseOpen(false)}>
        <Paper
          sx={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: { xs: '90%', sm: 500 },
            maxHeight: '90vh',
            overflow: 'auto',
            p: 4,
          }}
        >
          <Typography variant="h6" mb={2}>
            Submit New Expense
          </Typography>
          <ExpenseForm
            onSubmitSuccess={() => {
              setExpenseOpen(false);
            }}
          />
        </Paper>
      </Modal>
    </Box>
  );
};

export default DashboardLayout;
