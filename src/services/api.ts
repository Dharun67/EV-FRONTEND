import axios from 'axios';
import { resolveApiBaseUrl } from '../utils/envUrl';

const API_URL = resolveApiBaseUrl();

export const api = axios.create({
  baseURL: API_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor to normalize duplicate /api prefix and attach auth token
api.interceptors.request.use(
  (config) => {
    if (config.url && API_URL.endsWith('/api') && config.url.startsWith('/api/')) {
      config.url = config.url.replace(/^\/api/, '');
    }
    const token = localStorage.getItem('gridwise_token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Handle unauthorized (e.g., clear token, redirect to login)
      localStorage.removeItem('gridwise_token');
      // window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);
