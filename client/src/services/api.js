import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'https://estate-hub-7z51.vercel.app/api',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('estatehub-token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const getErrorMessage = (error) =>
  error.response?.data?.message || error.message || 'Something went wrong.';

export default api;
