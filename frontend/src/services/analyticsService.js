import api from './api';
export const getSummary = (params) => api.get('/analytics/summary', { params }).then((r) => r.data.data);
export const getWeekly = (params) => api.get('/analytics/weekly', { params }).then((r) => r.data.data);
export const getMonthly = (params) => api.get('/analytics/monthly', { params }).then((r) => r.data.data);
