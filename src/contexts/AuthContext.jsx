// src/contexts/AuthContext.jsx
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authAPI } from '../api/api';
import { Snackbar, Alert } from '@mui/material';
import { io } from "socket.io-client";

const AuthContext = createContext();

// Create socket instance once
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL 
  || import.meta.env.VITE_API_BASE_URL?.replace('/api', '') 
  || 'http://localhost:4000';

const socket = io(SOCKET_URL, {
  autoConnect: true,
  reconnection: true,
  reconnectionAttempts: 5,
  reconnectionDelay: 1000,
});

export function AuthProvider({ children }) {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [role, setRole] = useState(localStorage.getItem('role'));
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user') || 'null'));
  const [globalRefreshTrigger, setGlobalRefreshTrigger] = useState(0);

  // Toast notification state
  const [toastOpen, setToastOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [toastSev, setToastSev] = useState('info');

  const showToast = useCallback((message, severity = 'info') => {
    setToastMsg(message);
    setToastSev(severity);
    setToastOpen(true);
  }, []);

  // Initialize state from localStorage
  useEffect(() => {
    const storedToken = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');
    const storedRole = localStorage.getItem('role');
    if (storedToken && storedUser) {
      try {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
        setRole(storedRole);
      } catch (err) {
        console.error('Error parsing stored user:', err);
        logoutUser();
      }
    }
  }, []);

  // Socket: join room and listen for notifications
  useEffect(() => {
    if (user?.userId) {
      console.log("🔌 Joining socket room:", user.userId);
      socket.emit("join", user.userId);
    }

   socket.on("new_notification", (data) => {
  console.log("🔔 Notification received:", data);

  // Don't show "pending approval" alerts to the manager who just acted on it
  const type = data.type || '';
  if (user?.role === 'manager' && (
    type.includes('PENDING') || 
    type.includes('SUBMITTED') || 
    type.includes('EXPENSE_SUBMITTED') ||
    type.includes('FINANCE_PENDING')
  )) return;
  // Determine severity based on notification type
  let severity = 'info';
      if (type.includes('REJECTED') || type.includes('Rejected')) {
        severity = 'error';
      } else if (type.includes('APPROVED') || type.includes('Approved')) {
        severity = 'success';
      } else if (type.includes('PENDING') || type.includes('SUBMITTED')) {
        severity = 'warning';
      }

      showToast(data.message || data.title || 'New notification received', severity);
    });

    socket.on("expense_status_updated", (data) => {
      console.log("📊 Expense status updated:", data);
      setGlobalRefreshTrigger(prev => prev + 1);
    });

    socket.on("finance_refresh", () => {
      setGlobalRefreshTrigger(prev => prev + 1);
    });

    socket.on("monthly_balance_updated", (data) => {
      console.log("💰 Monthly balance updated:", data);
      // Only refresh and notify if user belongs to the updated department
      if (user && Number(user.departmentId) === Number(data.departmentId)) {
        setGlobalRefreshTrigger(prev => prev + 1);
        showToast("Monthly balance breakdown has been updated in real-time by the Manager.", "success");
      }
    });

    return () => {
      socket.off("new_notification");
      socket.off("expense_status_updated");
      socket.off("finance_refresh");
      socket.off("monthly_balance_updated");
    };
  }, [user, showToast]);

  // Safe JWT decode function
  const decodeToken = (token) => {
    try {
      const base64Payload = token.split('.')[1];
      const decoded = atob(base64Payload);
      return JSON.parse(decoded);
    } catch (err) {
      throw new Error('Invalid token');
    }
  };

  const loginUser = (newToken) => {
    try {
          // Clear any previous session data first to avoid stale role bleeding
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    localStorage.removeItem('user');
      const payload = decodeToken(newToken);
      const userData = {
        userId: payload.userId,
        email: payload.email,
        firstName: payload.firstName,
        lastName: payload.lastName,
        userName: payload.userName || `${payload.firstName || ''} ${payload.lastName || ''}`.trim(),
        role: payload.role,
        departmentId: payload.departmentId,
      };

      localStorage.setItem('token', newToken);
      localStorage.setItem('role', payload.role);
      localStorage.setItem('user', JSON.stringify(userData));

      setToken(newToken);
      setRole(payload.role);
      setUser(userData);

      console.log('User logged in:', userData);
    } catch (error) {
      console.error('Failed to decode token:', error);
      logoutUser();
    }
  };

  const triggerGlobalRefresh = () => {
    setGlobalRefreshTrigger((prev) => prev + 1);
  };

  const logoutUser = () => {
    setToken(null);
    setRole(null);
    setUser(null);
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    localStorage.removeItem('user');
    setTimeout(() => {
      window.location.href = 'https://digi.mahametro.org';
    }, 100);
  };

  const isAuthenticated = !!token;

  return (
    <AuthContext.Provider
      value={{
        token,
        role,
        user,
        isAuthenticated,
        loginUser,
        logoutUser,
        globalRefreshTrigger,
        triggerGlobalRefresh,
        socket,
        showToast,
      }}
    >
      {children}

      {/* Global real-time notification toast */}
      <Snackbar
        open={toastOpen}
        autoHideDuration={6000}
        onClose={() => setToastOpen(false)}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        sx={{ zIndex: 9999 }}
      >
        <Alert
          onClose={() => setToastOpen(false)}
          severity={toastSev}
          variant="filled"
          sx={{
            minWidth: 320,
            maxWidth: 480,
            fontSize: '0.95rem',
            boxShadow: 6,
            whiteSpace: 'pre-line',
          }}
        >
          {toastMsg}
        </Alert>
      </Snackbar>
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
