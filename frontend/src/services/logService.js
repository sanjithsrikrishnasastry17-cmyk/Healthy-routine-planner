import api from './api';
export const listLogs = (params) => api.get('/logs', { params }).then((r) => r.data);
export const createLog = (body) => api.post('/logs', body).then((r) => r.data);
export const updateLog = (id, body) => api.put(`/logs/${id}`, body).then((r) => r.data);
export const deleteLog = (id) => api.delete(`/logs/${id}`);
