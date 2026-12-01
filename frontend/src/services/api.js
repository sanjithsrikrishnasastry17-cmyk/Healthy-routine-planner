import axios from 'axios';
import { todayKey } from '../utils/dates';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
  timeout: 20000,
  headers: { 'X-Requested-With': 'XMLHttpRequest' },
});

api.interceptors.request.use((config) => {
  config.headers['X-Client-Date'] = todayKey();
  return config;
});

/** Turn any axios failure into { message, fieldErrors, status } on error.userMessage etc. */
export function normalizeError(error) {
  const status = error.response?.status;
  const data = error.response?.data;
  let message = data?.message;
  if (!error.response) {
    message = error.code === 'ECONNABORTED' ? 'The request timed out. Please try again.' : 'Cannot reach the server. Check your connection and try again.';
  } else if (!message) {
    message = status >= 500 ? 'Something went wrong on our side. Please try again.' : 'Request failed.';
  }
  const fieldErrors = {};
  (data?.errors || []).forEach((e) => { if (e.field && !fieldErrors[e.field]) fieldErrors[e.field] = e.message; });
  return { message, fieldErrors, status };
}

api.interceptors.response.use(
  (res) => res,
  (error) => {
    const info = normalizeError(error);
    error.info = info;
    const url = error.config?.url || '';
    if (info.status === 401 && !url.includes('/auth/login') && !url.includes('/auth/register') && !url.includes('/auth/me')) {
      window.dispatchEvent(new CustomEvent('hr:unauthorized'));
    }
    return Promise.reject(error);
  }
);

export default api;
