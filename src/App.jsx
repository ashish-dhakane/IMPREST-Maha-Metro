// import React from 'react';
// import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
// import LoginPage from './pages/LoginPage';
// import RegisterPage from './pages/RegisterPage';
// import AdminDashboard from './pages/AdminDashboard';
// import ManagerDashboard from './pages/ManagerDashboard';
// import UserDashboard from './pages/UserDashboard';
// import { AuthProvider } from './contexts/AuthContext';
// import PrivateRoute from './routes/PrivateRoute';

// function App() {
//   return (
//     <Router>
//       <AuthProvider>
//         <Routes>
//           <Route path="/" element={<LoginPage />} />
//           <Route
//             path="/admin-dashboard"
//             element={
//               <PrivateRoute allowedRoles={['Admin']}>
//                 <AdminDashboard />
//               </PrivateRoute>
//             }
//           />
//           <Route
//             path="/manager-dashboard"
//             element={
//               <PrivateRoute allowedRoles={['Manager']}>
//                 <ManagerDashboard />
//               </PrivateRoute>
//             }
//           />
//           <Route
//             path="/user-dashboard"
//             element={
//               <PrivateRoute allowedRoles={['User']}>
//                 <UserDashboard />
//               </PrivateRoute>
//             }
//           />
//           <Route path="/register" element={<RegisterPage />} /> {/* optional standalone access */}
//         </Routes>
//       </AuthProvider>
//     </Router>
//   );
// }

// export default App;
import { jwtDecode } from 'jwt-decode';

import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import Dashboard from './components/DashboardLayout';
import AdminDashboard from './pages/AdminDashboard';
import ManagerDashboard from './pages/ManagerDashboard';
import PrivateRoute from './routes/PrivateRoute';
import Unauthorized from './pages/Unauthorized';
import FinanceDashboard from './pages/FinanceDashboard';
import AttachmentViewer from './components/AttachmentViewer';
import UserHomePage from './components/UserHomePage';
import ManagerHomePage from './components/ManagerComponents/ManagerHomePage';
import ImprestForm from './components/ImprestForm';
import ImprestEditForm from './components/ImprestEditForm';
const LoginPageWrapper = () => {
  const token = localStorage.getItem('token');
  if (token) {
    try {
      const decoded = jwtDecode(token);
      const role = (decoded.role || '').toLowerCase();
      if (role === 'manager') return <Navigate to="/ManagerHome" replace />;
      if (role.includes('finance') || role === 'final approval') return <Navigate to="/finance" replace />;
      if (role === 'admin') return <Navigate to="/admin-dashboard" replace />;
      return <Navigate to="/user-dashboard" replace />;
    } catch {
      // invalid token, show login
    }
  }
  return <LoginPage />;
};
function App() {
  return (
    <Router>
      <Routes>
        {/* Default to login */}
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<LoginPageWrapper />} />
        <Route path="/unauthorized" element={<Unauthorized />} />

        {/* Protected user routes */}
        <Route
          path="/user-dashboard"
          element={
            <PrivateRoute allowedRoles={['user']}>
              <UserHomePage />
            </PrivateRoute>
          }
        />
        <Route
          path="/imprest-form"
          element={
            <PrivateRoute allowedRoles={['user']}>
              <ImprestForm />
            </PrivateRoute>
          }
        />
        <Route
          path="/edit-imprest"
          element={
            <PrivateRoute allowedRoles={['user']}>
              <ImprestEditForm />
            </PrivateRoute>
          }
        />

        {/* Protected admin routes */}
        <Route
          path="/admin-dashboard"
          element={
            <PrivateRoute allowedRoles={['Admin']}>
              <AdminDashboard />
            </PrivateRoute>
          }
        />

        {/* Protected manager routes */}
        <Route
          path="/ManagerHome"
          element={
            <PrivateRoute allowedRoles={['manager']}>
              <ManagerHomePage />
            </PrivateRoute>
          }
        />
        <Route
          path="/manager-dashboard/:urlYear/:urlMonth"
          element={
            <PrivateRoute allowedRoles={['manager']}>
              <ManagerDashboard />
            </PrivateRoute>
          }
        />

        {/* Protected finance routes */}
        <Route
          path="/finance"
          element={
            <PrivateRoute allowedRoles={['Finance', 'Finance 1', 'Finance 2', 'Finance 3', 'Finance L1', 'Finance L2', 'Finance L3', 'Final Approval', 'finance l1', 'finance l2', 'finance l3', 'final approval']}>
              <FinanceDashboard />
            </PrivateRoute>
          }
        />

        {/* Shared routes that still require auth (any logged-in user) */}
        <Route
          path="/dashboard"
          element={
            <PrivateRoute allowedRoles={['user', 'Admin', 'manager', 'Finance', 'Finance 1', 'Finance 2', 'Finance 3', 'Finance L1', 'Finance L2', 'Finance L3', 'Final Approval', 'finance l1', 'finance l2', 'finance l3', 'final approval']}>
              <Dashboard />
            </PrivateRoute>
          }
        />
        <Route
          path="/expense-view/:expenseId"
          element={
            <PrivateRoute allowedRoles={['user', 'Admin', 'manager', 'Finance', 'Finance 1', 'Finance 2', 'Finance 3', 'Finance L1', 'Finance L2', 'Finance L3', 'Final Approval', 'finance l1', 'finance l2', 'finance l3', 'final approval']}>
              <AttachmentViewer />
            </PrivateRoute>
          }
        />
        <Route
          path="/view-attachments/:expenseId"
          element={
            <PrivateRoute allowedRoles={['User', 'Admin', 'manager', 'Finance', 'Finance 1', 'Finance 2', 'Finance 3', 'Finance L1', 'Finance L2', 'Finance L3', 'Final Approval', 'finance l1', 'finance l2', 'finance l3', 'final approval']}>
              <AttachmentViewer />
            </PrivateRoute>
          }
        />

        {/* Registration is typically an admin-only feature, but keep route public if needed */}
        <Route path="/register" element={<RegisterPage />} />

        {/* Catch-all: redirect unknown routes to login */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Router>
  );
}

export default App;