import api from './client';

// Thin wrappers around the REST API. Components call these instead of using axios directly,
// so every URL lives in one file.

export const authApi = {
  register: (data) => api.post('/auth/register', data).then((r) => r.data),
  login: (data) => api.post('/auth/login', data).then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data.user),
};

export const applicationsApi = {
  list: (params) => api.get('/applications', { params }).then((r) => r.data),
  get: (id) => api.get(`/applications/${id}`).then((r) => r.data.data),
  create: (data) => api.post('/applications', data).then((r) => r.data.data),
  update: (id, data) => api.patch(`/applications/${id}`, data).then((r) => r.data.data),
  remove: (id) => api.delete(`/applications/${id}`).then((r) => r.data),
  stats: () => api.get('/applications/stats').then((r) => r.data.data),
};
