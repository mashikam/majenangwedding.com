import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API_BASE = `${BACKEND_URL}/api`;

const api = axios.create({
  baseURL: API_BASE,
});

// Helper function for upload URLs
export const getUploadUrl = (filename) => `${BACKEND_URL}/api/uploads/${filename}`;

// Request interceptor to add token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;

// Auth API
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
  initSystem: () => api.post('/init'),
};

// Packages API
export const packagesAPI = {
  getAll: (params) => api.get('/packages', { params }),
  getById: (id) => api.get(`/packages/${id}`),
  create: (data) => api.post('/packages', data),
  update: (id, data) => api.put(`/packages/${id}`, data),
  delete: (id) => api.delete(`/packages/${id}`),
  uploadImages: (id, formData) => {
    return api.post(`/packages/${id}/upload-images`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  deleteImage: (id, filename) => api.delete(`/packages/${id}/images/${filename}`),
};

// Admin Packages API
export const adminPackagesAPI = {
  getAll: () => api.get('/packages'),
  getMUAs: () => api.get('/admin/muas'),
  create: (data) => api.post('/admin/packages', data),
  update: (id, data) => api.put(`/admin/packages/${id}`, data),
  delete: (id) => api.delete(`/admin/packages/${id}`),
  uploadImages: (id, formData) => {
    return api.post(`/admin/packages/${id}/upload-images`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

// MUA Profile API
export const muaAPI = {
  getMyProfile: () => api.get('/mua/profile'),
  updateProfile: (data) => api.put('/mua/profile', data),
  getProfile: (id) => api.get(`/mua/${id}`),
};

// Bookings API
export const bookingsAPI = {
  create: (data) => api.post('/bookings', data),
  getAll: () => api.get('/bookings'),
  getById: (id) => api.get(`/bookings/${id}`),
  cancel: (id) => api.put(`/bookings/${id}/cancel`),
};

// Payments API
export const paymentsAPI = {
  getByBooking: (bookingId) => api.get(`/payments/${bookingId}`),
  uploadProof: (bookingId, formData) => {
    return api.post(`/payments/${bookingId}/upload-proof`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  verify: (bookingId, data) => api.put(`/payments/${bookingId}/verify`, data),
};

// Reviews API
export const reviewsAPI = {
  create: (data) => api.post('/reviews', data),
  getByMUA: (muaId) => api.get(`/reviews/mua/${muaId}`),
  uploadImages: (reviewId, formData) => {
    return api.post(`/reviews/${reviewId}/upload-images`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};

// Notifications API
export const notificationsAPI = {
  getAll: () => api.get('/notifications'),
  getUnreadCount: () => api.get('/notifications/unread-count'),
  markAsRead: (id) => api.put(`/notifications/${id}/read`),
  markAllAsRead: () => api.put('/notifications/mark-all-read'),
};

// Bank Accounts API
export const bankAccountsAPI = {
  getAll: () => api.get('/bank-accounts'),
  create: (data) => api.post('/admin/bank-accounts', data),
  update: (id, data) => api.put(`/admin/bank-accounts/${id}`, data),
};

// Admin API
export const adminAPI = {
  getUsers: () => api.get('/admin/users'),
  getStats: () => api.get('/admin/stats'),
};

// Reports API
export const reportsAPI = {
  getMUAPDF: (muaId, params) => {
    return api.get(`/reports/mua/${muaId}/pdf`, {
      params,
      responseType: 'blob',
    });
  },
  getMUAExcel: (muaId, params) => {
    return api.get(`/reports/mua/${muaId}/excel`, {
      params,
      responseType: 'blob',
    });
  },
};
