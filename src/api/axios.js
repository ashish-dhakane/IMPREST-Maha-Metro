// src/api/axios.js
import axios from 'axios';
console.log("API base URL:", import.meta.env.VITE_API_BASE_URL);

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});
console.log("api",api)
export default api;
