// import React, { useState, useEffect, useRef } from 'react';
// import socket from "../../socket/socket";
// import {
//   AppBar, Toolbar, IconButton, Typography,
//   Box, CssBaseline, Button,
//   Grid,
//   List, ListItem, ListItemIcon, ListItemButton, ListItemText, // Added ListItemText
//   Drawer, Divider, // Added Divider
//   Snackbar, Alert,
//   Card, CardContent,
//   useTheme,
//   Stack, 
//   Badge, 
//   Avatar, 
//   Popper, // Added Popper
//   Grow, // Added Grow
//   Paper, // Added Paper
//   ClickAwayListener, // Added ClickAwayListener
// } from '@mui/material';
// import MenuIcon from '@mui/icons-material/Menu';
// import ChevronLeftIcon from '@mui/icons-material/ChevronLeft'; // New icon for collapse
// import HomeIcon from '@mui/icons-material/Home'; 
// import AssignmentIcon from '@mui/icons-material/Assignment'; 
// import FolderOpenIcon from '@mui/icons-material/FolderOpen'; 
// import SettingsIcon from '@mui/icons-material/Settings'; 
// import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet'; 
// import NotificationsIcon from '@mui/icons-material/Notifications'; 
// import EmailIcon from '@mui/icons-material/Email'; 
// import ExitToAppIcon from '@mui/icons-material/ExitToApp'; 
// import { useNavigate } from 'react-router-dom';
// import { useAuth } from '../contexts/AuthContext';

// import departmentApi from "../api/departmentApi"; 
// import expenseApi from '../api/expenseApi'; 
// import DashboardCharts from '../components/DashboardCharts'; // Assuming you have a components folder
// import ImprestEditForm from '../components/ImprestEditForm'; // NEW IMPORT
// import ImprestForm from '../components/ImprestForm';
// import MonthlyApprovalSummary from '../components/MonthlyApprovalSummary'; // Reusing MonthlyApprovalSummary for Imprest List
// import ManagerApprovalTable from '../ManagerComponents/ManagerApprovalTable';

// // --- Constants ---
// const collapsedDrawerWidth = 80; // Icon-only width
// const expandedDrawerWidth = 240; // Expanded width

// // --- Sidebar Component (MODIFIED for Expand/Collapse) ---
// const Sidebar = ({ navigate, logoutUser, isSidebarOpen, handleDrawerToggle, isSidebarExpanded, handleSidebarToggle, currentDrawerWidth,handleOpenImprestList, handleOpenImprestForm, switchToDashboard }) => {
    
//     // Items with full text labels
//     const sidebarItems = [
//         //  CHANGE: Use the internal state setter function (switchToDashboard) instead of navigate('/')
//         { text: 'Dashboard', icon: <HomeIcon sx={{ fontSize: 30 }} />, onClick: switchToDashboard },
//         { text: 'Create Imprest', icon: <AssignmentIcon sx={{ fontSize: 30 }} />, onClick: handleOpenImprestForm }, // << UPDATED to call the form opener
//         // { text: 'Imprest List', icon: <FolderOpenIcon sx={{ fontSize: 30 }} />, onClick: () => console.log('Documents Clicked') },
//         { text: 'Imprest List', icon: <FolderOpenIcon sx={{ fontSize: 30 }} />, onClick: handleOpenImprestList },
//         { text: 'Imprest Policy & SOP', icon: <AccountBalanceWalletIcon sx={{ fontSize: 30 }} />, onClick: () => console.log('Payments Clicked') },
//         { text: 'Note Format', icon: <EmailIcon sx={{ fontSize: 30 }} />, onClick: () => console.log('Messages Clicked') },
//         // { text: 'Settings', icon: <SettingsIcon sx={{ fontSize: 30 }} />, onClick: () => console.log('Settings Clicked') },
//     ];
    
//     const theme = useTheme();

//     const drawerContent = (
//         <Box 
//             sx={{ 
//                 overflowX: 'hidden', 
//                 display: 'flex',
//                 flexDirection: 'column',
//                 justifyContent: 'space-between', 
//                 height: '100%',
//                 py: 2, 
//             }}
//         >
//             {/* Top Section: Logo & Toggle Button */}
//             <Box 
//                 sx={{ 
//                     textAlign: isSidebarExpanded ? 'left' : 'center',
//                     display: 'flex',
//                     alignItems: 'center',
//                     justifyContent: isSidebarExpanded ? 'space-between' : 'center',
//                     mb: 4, 
//                     mt: 1,
//                     px: isSidebarExpanded ? 1 : 0, 
//                 }}
//             >
//                 {isSidebarExpanded && (
//                     <Typography variant="h6" sx={{ color: '#FFD700', fontWeight: 'bold', ml: 1 }}>
//                       MAHA METRO
//                     </Typography>
//                 )}
//                 {/* Toggle Button */}
//                 <IconButton 
//                     onClick={handleSidebarToggle}
//                     sx={{ p: 0, color: '#f5f5f5', ml: isSidebarExpanded ? 0 : 0 }} 
//                 >
//                     {isSidebarExpanded ? 
//                         <ChevronLeftIcon sx={{ fontSize: 30 }} /> : 
//                         <MenuIcon sx={{ fontSize: 30 }} />
//                     }
//                 </IconButton>
//             </Box>

//             {/* Main Navigation Items */}
//             <List sx={{ color: 'white', flexGrow: 1 }}>
//                 {sidebarItems.map((item, index) => (
//                     <ListItem key={index} disablePadding>
//                         <ListItemButton 
//                             onClick={item.onClick}
//                             sx={{
//                                 minHeight: 48,
//                                 justifyContent: isSidebarExpanded ? 'initial' : 'center', 
//                                 px: 2.5,
//                                 '&:hover': {
//                                     bgcolor: '#4F46E5', 
//                                 },
//                                 '& .MuiListItemIcon-root': {
//                                     minWidth: 0,
//                                     mr: isSidebarExpanded ? 3 : 'auto', 
//                                     justifyContent: 'center',
//                                     color: 'white',
//                                 },
//                             }}
//                         >
//                             <ListItemIcon>
//                                 {item.icon}
//                             </ListItemIcon>
//                             {isSidebarExpanded && <ListItemText primary={item.text} sx={{ opacity: 1 }} />}
//                         </ListItemButton>
//                     </ListItem>
//                 ))}
//             </List>
            
//             {/* Logout Button (Bottom) - Note: This is NOT the primary logout */}
//             <List>
//                 <ListItem disablePadding sx={{ mt: 'auto' }}>
//                     <ListItemButton 
//                         onClick={logoutUser} 
//                         sx={{ 
//                             minHeight: 48,
//                             justifyContent: isSidebarExpanded ? 'initial' : 'center',
//                             px: 2.5,
//                             color: '#f87171', 
//                             '&:hover': { bgcolor: '#4F46E5' }, 
//                             '& .MuiListItemIcon-root': { 
//                                 minWidth: 0, 
//                                 mr: isSidebarExpanded ? 3 : 'auto', 
//                                 justifyContent: 'center',
//                                 color: '#f87171' 
//                             }
//                         }}
//                     >
//                         <ListItemIcon><ExitToAppIcon sx={{ fontSize: 30 }} /></ListItemIcon>
//                         {isSidebarExpanded && <ListItemText primary="Logout" />}
//                     </ListItemButton>
//                 </ListItem>
//             </List>
//         </Box>
//     );

//     const container = window !== undefined ? () => window.document.body : undefined;

//     return (
//         <Box 
//             component="nav" 
//             sx={{ 
//                 width: { sm: currentDrawerWidth }, 
//                 flexShrink: { sm: 0 },
//             }}
//         >
//             {/* Temporary Drawer (Mobile/Small Screens) */}
//             <Drawer
//                 container={container}
//                 variant="temporary"
//                 open={isSidebarOpen}
//                 onClose={handleDrawerToggle}
//                 ModalProps={{ keepMounted: true }}
//                 sx={{
//                     display: { xs: 'block', sm: 'none' },
//                     '& .MuiDrawer-paper': { 
//                         boxSizing: 'border-box', 
//                         width: expandedDrawerWidth, 
//                         bgcolor: '#312E81', 
//                         borderRight: 'none', 
//                     },
//                 }}
//             >
//                 {drawerContent}
//             </Drawer>
            
//             {/* Permanent Drawer (Desktop/Large Screens) */}
//             <Drawer
//                 variant="permanent" 
//                 open 
//                 sx={{
//                     display: { xs: 'none', sm: 'block' },
//                     width: currentDrawerWidth,
//                     '& .MuiDrawer-paper': { 
//                         boxSizing: 'border-box', 
//                         width: currentDrawerWidth, 
//                         bgcolor: '#312E81', 
//                         borderRight: 'none',
//                         position: 'fixed', 
//                         height: '100%',
//                         transition: theme.transitions.create('width', {
//                             easing: theme.transitions.easing.sharp,
//                             duration: theme.transitions.duration.enteringScreen,
//                         }),
//                     },
//                 }}
//             >
//                 {drawerContent}
//             </Drawer>
//         </Box>
//     );
// };

// // --- DashboardCard Component ---
// const DashboardCard = ({ title, value, icon, backgroundColor, textColor }) => (
//     <Card 
//         sx={{ 
//             height: 160, 
//             display: 'flex', 
//             flexDirection: 'column', 
//             justifyContent: 'center', 
//             alignItems: 'center', 
//             bgcolor: backgroundColor, 
//             color: textColor,
//             borderRadius: 2, 
//             boxShadow: '0 4px 15px rgba(0,0,0,0.1)',
//             transition: 'transform 0.2s',
//             '&:hover': { transform: 'translateY(-3px)', boxShadow: '0 6px 20px rgba(0,0,0,0.15)' },
//             p: 2, 
//             textAlign: 'center',
//         }}
//     >
//         {React.cloneElement(icon, { sx: { fontSize: 40, mb: 1 } })} 
//         <Typography variant="h4" sx={{ fontWeight: 'bold' }}>{value}</Typography>
//         <Typography variant="subtitle2" sx={{ opacity: 0.8 }}>{title}</Typography>
//     </Card>
// );

// // --- ChartPlaceholder ---
// const ChartPlaceholder = ({ title }) => (
//   <Card
//     sx={{
//       p: 2,
//       display: 'flex',
//       flexDirection: 'column',
//       height: 350,
//       borderRadius: 2,
//       boxShadow: '0 4px 12px 0 rgba(0,0,0,0.05)',
//       bgcolor: 'white', 
//     }}
//   >
//     <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 2, color: '#333' }}>
//       {title}
//     </Typography>
//     <Box
//       sx={{
//         flexGrow: 1,
//         display: 'flex',
//         alignItems: 'center',
//         justifyContent: 'center',
//         bgcolor: '#FAFAFA',
//         borderRadius: 1,
//         color: '#BDBDBD',
//       }}
//     >
//       <Typography variant="h5">[Chart/Graph Area]</Typography>
//     </Box>
//   </Card>
// );

// // --- Main UserHomePage Component (MODIFIED) ---
// const UserHomePage = () => {
//   const { user, logoutUser } = useAuth(); 
//   const navigate = useNavigate();
//   const theme = useTheme();

//   // New state to manage the current main content view
//   // CHANGED: Added 'DetailedList'
//   const [currentView, setCurrentView] = useState('Dashboard'); 
//   // NEW: State to hold the data for the specific month selected
//   const [selectedMonthData, setSelectedMonthData] = useState(null);
//   // NEW STATE: To hold the data of the imprest being edited
//   const [imprestToEdit, setImprestToEdit] = useState(null);

//   // Mobile drawer state
//   const [isSidebarOpen, setIsSidebarOpen] = useState(false); 
//   // Desktop collapse/expand state - initialized to false (collapsed)
//   const [isSidebarExpanded, setIsSidebarExpanded] = useState(false);
  
//   // Calculate the current drawer width dynamically
//   const currentDrawerWidth = isSidebarExpanded ? expandedDrawerWidth : collapsedDrawerWidth;

//   // Toggle for the temporary (mobile) drawer
//   const handleDrawerToggle = () => {
//     setIsSidebarOpen(!isSidebarOpen);
//   };
  
//   // Toggle for the permanent (desktop) drawer
//   const handleSidebarToggle = () => {
//     setIsSidebarExpanded(!isSidebarExpanded);
//   };

//   // Function to switch to the Imprest Form View
//   const handleOpenImprestForm = () => {
//       setCurrentView('ImprestForm');
//       // Close mobile drawer if it's open
//       if (isSidebarOpen) {
//           setIsSidebarOpen(false);
//       }
//   };
  
//   // UPDATED: Function to switch to the Monthly Summary List View
//   const handleOpenImprestList = () => {
//       // Clear any previously selected month data
//       setSelectedMonthData(null);
//       setCurrentView('ImprestList');
//       if (isSidebarOpen) {
//           setIsSidebarOpen(false);
//       }
//   };
//   const [selectedMonthView, setSelectedMonthView] = useState(null);
//   const [selectedMonthEdit, setSelectedMonthEdit] = useState(null);

//   // NEW: Function to handle the 'View' button click from MonthlyApprovalSummary
//   const handleViewMonthDetails = (monthData) => {
//       setSelectedMonthData(monthData); // Store the specific month's data
//       setCurrentView('DetailedList'); // Switch to the detailed view
//       if (isSidebarOpen) {
//           setIsSidebarOpen(false);
//       }
//   };
//     const handleEditMonth = (data) => {
      
//     setCurrentView("EditImprestForm");   // close view if open
//     setSelectedMonthEdit(data);   // open edit form
//     };
//   // NEW: Function to handle the 'Edit' button click from ApprovalTable
//   const handleEditImprest = (imprestData) => { // << ADDED
//     // console.log("handleEditImprest called with data:", imprestData);
//       setImprestToEdit(imprestData); // Store the specific imprest data
//       setCurrentView('EditImprest'); // Switch to the edit view
//       if (isSidebarOpen) {
//           setIsSidebarOpen(false);
//       }
//   }; // << ADDED

//   // Function to switch back to the Dashboard View
//   const switchToDashboard = () => {
//       setCurrentView('Dashboard');
//       setSelectedMonthData(null); // Clear selected data on dashboard switch
//       setImprestToEdit(null); // Clear editing data // << ADDED
//   };

//   const handleSubmitImprestSuccess = () => {
//       // Re-fetch dashboard data or show success message if needed
//       switchToDashboard();
//       // Re-fetch dashboard data logic here (e.g., call fetchDashboardData())
//       setSnackbarMessage('Imprest submitted successfully!');
//       setSnackbarSeverity('success');
//       setSnackbarOpen(true);
//   };
//   // --- NEW PROFILE POPUP STATE/HANDLERS ---
//   const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
//   const profileAnchorRef = useRef(null);
//   // Placeholder state for department name
//   const [departmentName, setDepartmentName] = useState("IT / Administration"); 

//   const handleProfileToggle = () => {
//       setIsProfileMenuOpen((prevOpen) => !prevOpen);
//   };

//   const handleProfileClose = (event) => {
//       if (profileAnchorRef.current && profileAnchorRef.current.contains(event.target)) {
//           return;
//       }
//       setIsProfileMenuOpen(false);
//   };

//   const handleLogoutClick = () => {
//       setIsProfileMenuOpen(false);
//       logoutUser();
//   };
//   // ----------------------------------------

//   // Snackbar state (kept for potential future use or errors)
//   const [snackbarOpen, setSnackbarOpen] = useState(false);
//   const [snackbarMessage, setSnackbarMessage] = useState('');
//   const [snackbarSeverity, setSnackbarSeverity] = useState('success');

//   const handleSnackbarClose = () => {
//     setSnackbarOpen(false);
//   };

//   // Dynamic Date and Time for AppBar
//   const [currentDateTime, setCurrentDateTime] = useState('');

//   // --- NEW STATE FOR EXPENSE DATA ---
//   const [expenseSummaryData, setExpenseSummaryData] = useState([]);
//   const [pendingCount, setPendingCount] = useState(0);
//   const [itemsToReview, setItemsToReview] = useState(0); 

//   // --- EFFECT FOR DATE/TIME ---
//   useEffect(() => {
//     const updateDateTime = () => {
//       const now = new Date();
//       const options = { 
//         weekday: 'long', 
//         year: 'numeric', 
//         month: 'long', 
//         day: 'numeric', 
//         hour: '2-digit', 
//         minute: '2-digit', 
//         second: '2-digit', 
//         hour12: true 
//       };
//       setCurrentDateTime(now.toLocaleString('en-US', options));
//     };

//     updateDateTime();
//     const timer = setInterval(updateDateTime, 1000); 

//     return () => clearInterval(timer); 
//   }, []);

//   // --- EFFECT FOR FETCHING DASHBOARD DATA ---
//   useEffect(() => {
//     // Extract dependencies to avoid potential linter warnings later
//     const token = user?.token || localStorage.getItem('token');
//     const departmentId = user?.departmentId; // Assuming user has departmentId

//     const fetchDashboardData = async () => {
//       // Added console.log for debugging start
//       console.log("Attempting to fetch dashboard data...", { departmentId, token: token ? 'Available' : 'Missing' });

//       if (!token || !departmentId) {
//         console.warn("User token or departmentId not available. Skipping API call.");
//         return;
//       }

//       const currentYear = new Date().getFullYear();

//       try {
//         const monthlySummary = await expenseApi.getMonthlySummaryForManager(departmentId, currentYear, token);

//         setExpenseSummaryData(monthlySummary);

//         // Calculate total pending count across all months,
//         const totalPending = monthlySummary.reduce((sum, item) => sum + (item.pendingCount || 0), 0);
//         setPendingCount(totalPending);
//         setItemsToReview(totalPending); // Use the same count for 'Items to Review' for now
        
//         // Optionally fetch department name
//         // NOTE: departmentApi.getDepartmentById requires a token, but the User object might already hold the name.

//       } catch (error) {
//         console.error("Failed to fetch dashboard data:", error);
//         setSnackbarMessage("Failed to load dashboard data.");
//         setSnackbarSeverity("error");
//         setSnackbarOpen(true);
//       }
//     };

//     fetchDashboardData();
//   // Changed dependency array to specifically listen for changes in the required values
//   }, [user, user?.departmentId]); // Removed localStorage.getItem('token') from dependency array as it's not a primitive

  
//   useEffect(() => {
//   const user = JSON.parse(localStorage.getItem("user"));

//   if (user?.userId) {
//     socket.emit("join", user.userId);
//   }

//   socket.off("new_notification"); 

//   socket.on("new_notification", (data) => {
//     setNotifications(prev => [data, ...prev]);
//     setUnreadCount(prev => prev + 1);
//   });

//   return () => {
//     socket.off("new_notification");
//   };
// }, []);

//   // --- Content Renderer based on currentView ---
//   const renderMainContent = () => {

    
//     if (currentView === 'EditImprest' && imprestToEdit) {
//         return (
//             <ImprestForm 
//                 onBack={handleOpenImprestList} // Go back to the Monthly Summary List
//                 onSubmitSuccess={handleSubmitImprestSuccess}
//                 initialData={imprestToEdit} // PASS THE DATA TO BE EDITED
//                 isEditing={true} // Explicitly tell the form it's in edit mode
//             />
//         );
//     }
      
//     if (currentView === 'ImprestForm') {
//         return (
//             <ImprestForm 
//                 // Pass a function to switch back to the dashboard after submission or cancellation
//                 onBack={switchToDashboard} 
//                 onSubmitSuccess={handleSubmitImprestSuccess}
//                 // Pass data needed for validation/submission
//                 // balance={/* pass actual balance prop if available */}
//                 // deptLimit={/* pass actual department limit prop if available */}
//             />
//         );
//     }
//     if (currentView === 'ImprestList') {
//         return (
//             <MonthlyApprovalSummary
//                 onBackClick={switchToDashboard}
//                 cardTitle="Imprest List Summary"
//                 onViewMonth={handleViewMonthDetails} 
//                 onEditMonth={handleEditMonth}
//             />
//         );
//     }
//     // NEW: Render ApprovalTable when a month is selected
//     // {console.log("Current View:", currentView, "Selected Month Data:", selectedMonthData);}         
//     if (currentView === 'DetailedList' && selectedMonthData) {
//         return (
//             // console.log("Rendering ApprovalTable for month:", selectedMonthData),
//             <ManagerApprovalTable
//                 // Pass the selected month's data directly as a prop, as location.state is now null
//                 initialMonthData={selectedMonthData} 
//                 // Pass the function to go back to the MonthlyApprovalSummary
//                 onBackClick={handleOpenImprestList} 
//                 // Pass the view type for appropriate title
//                 cardTitle={`Expenses for ${selectedMonthData.month}`}
//                 // NEW: Pass the edit handler to ApprovalTable
//                 onEditImprest={handleEditImprest} 
//             />
//         );
//     } else if (currentView === 'EditImprestForm' && selectedMonthEdit) {
//         return (
//             // console.log("No month data selected for editing.",selectedMonthEdit)
//             <ImprestEditForm
//                 onBack={handleOpenImprestList}
//                 onSubmitSuccess={handleSubmitImprestSuccess}
//                 initialData={selectedMonthEdit}
//                 isEditing={true}
//             />
//         );
//     }

//     // Default to Dashboard view
//     return (
//         <>
//             {/* Breadcrumbs-like navigation (simple text for now) */}
//             {/* <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
//                 Dashboard &gt; General Dashboard
//             </Typography> */}

//             {/* Dashboard Welcome */}
//             <Typography variant="h5" gutterBottom sx={{ color: '#333', fontWeight: 'bold', mb: 4 }}>
//               Welcome, {user?.name || 'User'}
//             </Typography>

//             {/* --- 1. Dashboard Cards --- */}
//             <Grid container spacing={3} sx={{ mb: 4 }}>
//                 <Grid item xs={12} sm={6} sx={{ minWidth: 300 }}>
//                     <DashboardCard 
//                         title="Inbox" 
//                         value={itemsToReview} 
//                         icon={<AssignmentIcon />} 
//                         backgroundColor="#8B5CF6" 
//                         textColor="white"
//                     />
//                 </Grid>
//                 <Grid item xs={12} sm={6} sx={{ minWidth: 300 }}>
//                     <DashboardCard 
//                         title="Imprest to be Approved" 
//                         value={pendingCount} 
//                         icon={<FolderOpenIcon />} 
//                         backgroundColor="#F59E0B" 
//                         textColor="white"
//                     />
//                 </Grid>
//             </Grid>

//             {/* --- 2. Charts Section --- */}
//             {expenseSummaryData.length > 0 ? (
//                 <DashboardCharts chartData={expenseSummaryData} />
//             ) : (
//                 <Grid container spacing={3}>
//                     <Grid item xs={12} md={6}><ChartPlaceholder title="Monthly Expense Summary"/></Grid>
//                     <Grid item xs={12} md={6}><ChartPlaceholder title="Pending Expense Count Over Time"/></Grid>
//                 </Grid>
//             )}
//         </>
//     );
//   };


//   return (
//     <Box sx={{ display: 'flex' }}>
//       <CssBaseline />
      
//       {/* --- App Bar (Header) --- */}
//       <AppBar
//         position="fixed"
//         elevation={0} 
//         sx={{
//           zIndex: theme.zIndex.drawer + 1,
//           bgcolor: '#1E40AF', 
//           color: 'white',
//           // This width and margin left are required because the AppBar is fixed.
//           width: { sm: `calc(100% - ${currentDrawerWidth}px)` }, 
//           marginLeft: { sm: `${currentDrawerWidth}px` }, 
//           transition: theme.transitions.create(['margin', 'width'], {
//              easing: theme.transitions.easing.sharp,
//              duration: theme.transitions.duration.enteringScreen,
//           }),
//         }}
//       >
//         <Toolbar>
//           {/* Menu Icon for Mobile ONLY */}
//           <IconButton
//             color="inherit"
//             aria-label="open drawer"
//             edge="start"
//             onClick={handleDrawerToggle}
//             sx={{ mr: 2, display: { sm: 'none' } }}
//           >
//             <MenuIcon />
//           </IconButton>
          
//           {/* Logo next to the title in the AppBar, similar to image */}
//           <Box sx={{ display: { xs: 'none', sm: 'flex' }, alignItems: 'center', mr: 2 }}>
//             <IconButton sx={{ p: 0, color: '#FFD700' }}> 
//               <img src="/logo-placeholder.png" alt="Logo" style={{ width: 32, height: 32 }} />
//             </IconButton>
//           </Box>
//           <Typography variant="h6" noWrap component="div" sx={{ flexGrow: 1, fontWeight: 'bold' }}>
//             {/* UPDATED: Dynamic Title based on view */}
//             {currentView === 'ImprestForm' ? 'Create Imprest' : 
//              currentView === 'EditImprest' ? 'Edit Imprest' : // << ADDED
//              currentView === 'ImprestList' ? 'Imprest List Summary' : 
//              'Dashboard'}
//           </Typography>
          
//           {/* Dynamic Date and Time */}
//           <Typography variant="body2" sx={{ mr: 3, fontSize: '0.9rem', display: { xs: 'none', md: 'block' } }}>
//             {currentDateTime}
//           </Typography>

//           {/* Icons on the right (Notifications, Profile) */}
//           <Stack direction="row" spacing={2} alignItems="center">
//             <IconButton color="inherit" size="large">
//               <Badge badgeContent={4} color="error"> 
//                 <NotificationsIcon />
//               </Badge>
//             </IconButton>
            
//             {/* PROFILE ICON BUTTON - ADDED REF AND TOGGLE */}
//             <IconButton 
//                 color="inherit" 
//                 size="large"
//                 ref={profileAnchorRef} // Attach ref
//                 onClick={handleProfileToggle} // Toggle on click
//                 sx={{ p: 0 }}
//             >
//                 <Avatar sx={{ bgcolor: '#9B59B6', width: 32, height: 32, fontSize: '1rem' }}>{user?.name ? user.name[0].toUpperCase() : 'U'}</Avatar>
//             </IconButton>

//           </Stack>
//         </Toolbar>
//       </AppBar>

//       {/* --- Sidebar (Expandable Permanent Drawer) --- */}
//       <Sidebar 
//           navigate={navigate} 
//           logoutUser={logoutUser} 
//           isSidebarOpen={isSidebarOpen} 
//           handleDrawerToggle={handleDrawerToggle} 
//           isSidebarExpanded={isSidebarExpanded}
//           handleSidebarToggle={handleSidebarToggle}
//           currentDrawerWidth={currentDrawerWidth} // Pass dynamic width
//           handleOpenImprestForm={handleOpenImprestForm} // << Passing the handler
//           handleOpenImprestList={handleOpenImprestList}
//           // 💥 NEW: Pass the switchToDashboard function
//           switchToDashboard={switchToDashboard} 
//       />

//       {/* --- Main Content Area --- */}
//       <Box
//         component="main"
//         sx={{
//           flexGrow: 1, // <<< This is now responsible for taking up all horizontal space.
//           p: 3,
//           minHeight: '100vh',
//           bgcolor: '#F3F4F6', 
//           // Removed redundant marginLeft.
//           transition: theme.transitions.create(['margin'], {
//              easing: theme.transitions.easing.sharp,
//              duration: theme.transitions.duration.enteringScreen,
//           }),
//           pt: 10, 
//         }}
//       >
//         <Toolbar /> 
        
//         {/* Render the appropriate content (Dashboard or ImprestForm) */}
//         {renderMainContent()}
        
//       </Box>

//       {/* --- PROFILE POPPER CARD --- */}
//       <Popper
//         open={isProfileMenuOpen}
//         anchorEl={profileAnchorRef.current}
//         role={undefined}
//         placement="bottom-end" 
//         transition
//         disablePortal
//         sx={{ zIndex: 3000 }} 
//       >
//         {({ TransitionProps }) => (
//             <Grow {...TransitionProps} style={{ transformOrigin: 'right top' }}>
//                 <Paper elevation={8} sx={{ minWidth: 250, borderRadius: 2, overflow: 'hidden' }}>
//                     <ClickAwayListener onClickAway={handleProfileClose}>
//                         <Box>
//                             {/* Header/User Info Section */}
//                             <Box sx={{ p: 2, display: 'flex', alignItems: 'center', bgcolor: '#F3F4F6' }}>
//                                 <Avatar sx={{ bgcolor: '#1E40AF', width: 40, height: 40, mr: 2 }}>
//                                     {user?.name ? user.name[0].toUpperCase() : 'U'}
//                                 </Avatar>
//                                 <Box>
//                                     <Typography variant="subtitle1" fontWeight="bold">
//                                         {user?.name || 'User Name'}
//                                     </Typography>
//                                     <Typography variant="body2" color="text.secondary">
//                                         {departmentName}
//                                     </Typography>
//                                 </Box>
//                             </Box>

//                             <Divider />
                            
//                             {/* Logout Button Section */}
//                             <List component="nav" sx={{ p: 0 }}>
//                                 <ListItemButton onClick={handleLogoutClick}>
//                                     <ListItemIcon sx={{ minWidth: 35 }}>
//                                         <ExitToAppIcon color="error" />
//                                     </ListItemIcon>
//                                     <ListItemText 
//                                         primary="Logout" 
//                                         primaryTypographyProps={{ color: 'error', fontWeight: 'bold' }}
//                                     />
//                                 </ListItemButton>
//                             </List>
//                         </Box>
//                     </ClickAwayListener>
//                 </Paper>
//             </Grow>
//         )}
//       </Popper>

//       {/* Snackbar Notification (unchanged) */}
//       <Snackbar
//         open={snackbarOpen}
//         autoHideDuration={6000}
//         onClose={handleSnackbarClose}
//         anchorOrigin={{ vertical: 'top', horizontal: 'center' }}
//       >
//         <Alert
//           onClose={handleSnackbarClose}
//           severity={snackbarSeverity}
//           sx={{
//             fontSize: '1rem',
//             fontWeight: 'bold',
//             borderRadius: '8px',
//           }}
//         >
//           {snackbarMessage}
//         </Alert>
//       </Snackbar>
//       {/* Removed Dialog component */}
//     </Box>
//   );
// };
// export default UserHomePage;