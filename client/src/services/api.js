import axios from 'axios';

const api = axios.create({ baseURL: '/api' });

// Attach JWT to every request
api.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// On 401, clear storage (token expired / deactivated)
api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// ── Auth ──────────────────────────────────────────────────────────────────────
export const login = (email, password) =>
  api.post('/auth/login', { email, password }).then(r => r.data.data);

// ── Requests ──────────────────────────────────────────────────────────────────
export const getRequests = (params = {}) =>
  api.get('/requests', { params }).then(r => r.data.data);

export const getRequest = id =>
  api.get(`/requests/${id}`).then(r => r.data.data);

export const createRequest = data =>
  api.post('/requests', data).then(r => r.data.data);

export const updateRequest = (id, data) =>
  api.put(`/requests/${id}`, data).then(r => r.data.data);

export const submitDecision = (requestId, data) =>
  api.post(`/requests/${requestId}/decision`, data).then(r => r.data.data);

// ── Attendance ────────────────────────────────────────────────────────────────
export const getAttendance = requestId =>
  api.get(`/attendance/${requestId}`).then(r => r.data.data);

export const markAttendance = data =>
  api.post('/attendance', data).then(r => r.data.data);

export const getClassSummary = () =>
  api.get('/attendance/summary/my-class').then(r => r.data.data);

export const acknowledgeRequest = requestId =>
  api.post(`/attendance/acknowledge/${requestId}`).then(r => r.data.data);

// ── Admin ─────────────────────────────────────────────────────────────────────
export const getAdminUsers = (params = {}) =>
  api.get('/admin/users', { params }).then(r => r.data.data);

export const createAdminUser = data =>
  api.post('/admin/users', data).then(r => r.data.data);

export const updateAdminUser = (id, data) =>
  api.put(`/admin/users/${id}`, data).then(r => r.data.data);

export const deactivateAdminUser = id =>
  api.delete(`/admin/users/${id}`).then(r => r.data.data);

export const getAdminClasses = () =>
  api.get('/admin/classes').then(r => r.data.data);

export const createAdminClass = data =>
  api.post('/admin/classes', data).then(r => r.data.data);

export const getDepartments = () =>
  api.get('/admin/departments').then(r => r.data.data);

export const getActivityIncharges = () =>
  api.get('/admin/activity-incharges').then(r => r.data.data);

export const getEventCoordinators = () =>
  api.get('/admin/event-coordinators').then(r => r.data.data);

export default api;
