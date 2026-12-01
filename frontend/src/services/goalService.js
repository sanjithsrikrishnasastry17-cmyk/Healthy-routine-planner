import api from './api';
export const listGoals = (params) => api.get('/goals', { params }).then((r) => r.data.data);
export const createGoal = (body) => api.post('/goals', body).then((r) => r.data.data);
export const updateGoal = (id, body) => api.put(`/goals/${id}`, body).then((r) => r.data.data);
export const deleteGoal = (id) => api.delete(`/goals/${id}`);
