import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { jwtDecode } from 'jwt-decode';

const PrivateRoute = ({ children, allowedRoles }) => {
  const { token } = useAuth();

  // If no token exists, redirect to the login page.
  if (!token) {
    return <Navigate to="/login" replace />;
  }

  try {
    const decoded = jwtDecode(token);
    const role = decoded.role;
      // decoded['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'];

    console.log('Decoded Role:', role);

    if (role && allowedRoles.some(r => r.toLowerCase() === role.toLowerCase())) {
      return children;
    }

console.warn('User role not authorized or missing:', role);
return <Navigate to="/unauthorized" replace />;   {/* ✅ Correct redirect */}
  } catch (error) {
    console.error('Error decoding token or accessing role:', error);
    return <Navigate to="/login" replace />;
  }
};

export default PrivateRoute;
