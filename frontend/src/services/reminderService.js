import api from './api';
export const listReminders = () => api.get('/reminders').then((r) => r.data.data);
export const createReminder = (body) => api.post('/reminders', body).then((r) => r.data.data);
export const updateReminder = (id, body) => api.put(`/reminders/${id}`, body).then((r) => r.data.data);
export const deleteReminder = (id) => api.delete(`/reminders/${id}`);
