import axios from 'axios';

const resolveBaseURL = () => {
  const raw = (import.meta.env.VITE_API_URL || '/api').trim();
  if (!raw) return '/api';

  // Support absolute URLs (https://host), relative paths (/api), and protocol-relative values.
  const normalized = raw.replace(/\/+$/, '');
  if (normalized.endsWith('/api')) return normalized;

  // If a custom backend URL/path is provided without the /api prefix, append it.
  // This prevents deployed misconfiguration like VITE_API_URL=https://backend.example.com
  // from calling /auth/login instead of /api/auth/login.
  return `${normalized}/api`;
};

const api = axios.create({
  baseURL: resolveBaseURL(),
  headers: { 'Content-Type': 'application/json' }
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('cmp_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.message ||
      error.message ||
      'Something went wrong. Please try again.';
    // Auto-logout on 401 for expired sessions (but not on login page attempts)
    if (error.response?.status === 401) {
      const url = error.config?.url || '';
      if (!url.includes('/auth/login')) {
        localStorage.removeItem('cmp_token');
        localStorage.removeItem('cmp_user');
        // Let the app react via storage/event; avoid hard redirect loops
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject({ ...error, message });
  }
);

export default api;
