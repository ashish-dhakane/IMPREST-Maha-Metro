// src/api/axiosConfig.js
import axios from 'axios';

// Create an Axios instance with a base URL and default headers.
// The baseURL is taken from the environment variable VITE_API_BASE_URL.
// This allows for easy configuration of the backend API endpoint.
const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  // headers: {
  //   'Content-Type': 'application/json',
  // },
});

// Attach the JWT token to every request if it exists.
axiosInstance.interceptors.request.use(
  (config) => {
    try {
      const token = localStorage.getItem('token');
      if (token && !config.headers.Authorization) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (e) {
      console.error('Error reading auth token from localStorage:', e);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Global response handler for auth errors.
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;

if (status === 401) {
  // Only logout on 401 (unauthorized), not 403 (forbidden/role mismatch)
  // Add a small delay to avoid false logouts on page refresh
  const token = localStorage.getItem('token');
  if (token) {
    try {
      // Check if token is actually expired before logging out
      const payload = JSON.parse(atob(token.split('.')[1]));
      const isExpired = payload.exp && payload.exp * 1000 < Date.now();
      if (isExpired) {
        localStorage.removeItem('token');
        localStorage.removeItem('role');
        localStorage.removeItem('user');
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
      }
      // If not expired, ignore the 401 — it was a race condition on refresh
    } catch (e) {
      console.error('Error checking token expiry:', e);
    }
  }
}

    return Promise.reject(error);
  }
);

// Log the API base URL for debugging purposes.
console.log('API base URL:', import.meta.env.VITE_API_BASE_URL);

// Export the configured Axios instance for use in other API modules.
export default axiosInstance;
