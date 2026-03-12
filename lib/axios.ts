import axios from 'axios';
import { clearAuth } from './auth';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  const adminKey = localStorage.getItem('adminKey');

  if (token) {
    config.headers['Authorization'] = `Bearer ${token}`;
  }
  if (adminKey && config.url?.startsWith('/admin')) {
    config.headers['x-admin-key'] = adminKey;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401) {
      clearAuth();
      window.location.href = '/login';
    }
    return Promise.reject(error);
  },
);

export default api;
