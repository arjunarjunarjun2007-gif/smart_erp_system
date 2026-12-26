import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor: Attach JWT Token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('erp_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Handle 401 Unauthenticated
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Clear token if expired/invalid
      if (!window.location.pathname.includes('/login')) {
        localStorage.removeItem('erp_token');
        localStorage.removeItem('erp_user');
        window.location.href = '/login?session=expired';
      }
    }
    return Promise.reject(error);
  }
);

// API Endpoints Helper Methods
export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  demoLogin: (role) => api.post('/auth/demo-login', { role }),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data),
  updatePassword: (data) => api.put('/auth/updatepassword', data),
};

export const dashboardAPI = {
  getAdminStats: () => api.get('/dashboard/admin'),
  getHODStats: () => api.get('/dashboard/hod'),
  getInchargeStats: () => api.get('/dashboard/incharge'),
  getFacultyStats: () => api.get('/dashboard/faculty'),
  getStudentStats: () => api.get('/dashboard/student'),
  getPlacementStats: () => api.get('/dashboard/placement'),
};

export const inchargeAPI = {
  getClassStudents: (params) => api.get('/incharge/students', { params }),
  getStudent360: (id) => api.get(`/incharge/student/${id}`),
  enrollStudent: (data) => api.post('/incharge/students', data),
  updateStudent: (id, data) => api.put(`/incharge/student/${id}`, data),
  sendStudentAlert: (data) => api.post('/incharge/notify', data),
  sendFeeReminder: (data) => api.post('/incharge/fee-reminder', data),
  getSubjects: () => api.get('/incharge/subjects'),
  markAttendance: (data) => api.post('/incharge/attendance', data),
  saveMarks: (data) => api.post('/incharge/marks', data),
  getAttendanceAnalytics: (params) => api.get('/incharge/attendance-analytics', { params }),
};

export const studentAPI = {
  getAll: (params) => api.get('/students', { params }),
  getById: (id) => api.get(`/students/${id}`),
  create: (data) => api.post('/students', data),
  update: (id, data) => api.put(`/students/${id}`, data),
  delete: (id) => api.delete(`/students/${id}`),
  exportUrl: (format = 'csv', params = {}) => {
    const search = new URLSearchParams({ format, ...Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v != null)) });
    return `/api/students/export?${search.toString()}`;
  },
  exportStudents: (params) => api.get('/students/export', { params, responseType: 'blob' }),
};

export const facultyAPI = {
  getAll: (params) => api.get('/faculty', { params }),
  getById: (id) => api.get(`/faculty/${id}`),
  create: (data) => api.post('/faculty', data),
  update: (id, data) => api.put(`/faculty/${id}`, data),
  delete: (id) => api.delete(`/faculty/${id}`),
};

export const hodAPI = {
  getAll: (params) => api.get('/hods', { params }),
  getById: (id) => api.get(`/hods/${id}`),
  create: (data) => api.post('/hods', data),
  update: (id, data) => api.put(`/hods/${id}`, data),
  remove: (id, params) => api.delete(`/hods/${id}`, { params }),
};

export const departmentAPI = {
  getAll: () => api.get('/departments'),
  getById: (id) => api.get(`/departments/${id}`),
  create: (data) => api.post('/departments', data),
  update: (id, data) => api.put(`/departments/${id}`, data),
  assignMembers: (id, data) => api.put(`/departments/${id}/assign`, data),
  delete: (id) => api.delete(`/departments/${id}`),
};

export const subjectAPI = {
  getAll: (params) => api.get('/subjects', { params }),
  create: (data) => api.post('/subjects', data),
  update: (id, data) => api.put(`/subjects/${id}`, data),
  delete: (id) => api.delete(`/subjects/${id}`),
};

export const attendanceAPI = {
  mark: (data) => api.post('/attendance', data),
  getAttendance: (params) => api.get('/attendance', { params }),
  getStudentAttendance: (studentId, params) => api.get(`/attendance/student/${studentId}`, { params }),
  getAnalytics: (params) => api.get('/attendance/analytics', { params }),
};

export const markAPI = {
  save: (data) => api.post('/marks', data),
  bulkSave: (data) => api.post('/marks/bulk', data),
  getMarks: (params) => api.get('/marks', { params }),
  getStudentReport: (studentId) => api.get(`/marks/student/${studentId}`),
  getAnalytics: (params) => api.get('/marks/analytics', { params }),
};

export const feeAPI = {
  getFees: (params) => api.get('/fees', { params }),
  getById: (id) => api.get(`/fees/${id}`),
  create: (data) => api.post('/fees', data),
  update: (id, data) => api.put(`/fees/${id}`, data),
  pay: (data) => api.post('/fees/pay', data),
  getPayments: (params) => api.get('/fees/payments', { params }),
  downloadReceipt: (id) => api.get(`/fees/receipt/${id}`, { responseType: 'blob' }),
  exportFees: (params) => api.get('/fees/export', { params, responseType: 'blob' }),
  sendReminder: (id) => api.post(`/fees/${id}/remind`),
};

export const classInchargeAPI = {
  getAll: (params) => api.get('/class-incharges', { params }),
  getById: (id) => api.get(`/class-incharges/${id}`),
  create: (data) => api.post('/class-incharges', data),
  update: (id, data) => api.put(`/class-incharges/${id}`, data),
  toggleStatus: (id, accountStatus) => api.put(`/class-incharges/${id}/status`, { accountStatus }),
  resetCredentials: (id, data) => api.put(`/class-incharges/${id}/reset-credentials`, data),
  assignStudents: (id, studentIds) => api.put(`/class-incharges/${id}/assign-students`, { studentIds }),
  remove: (id) => api.delete(`/class-incharges/${id}`),
};

export const leaveAPI = {
  getAll: (params) => api.get('/leaves', { params }),
  create: (data) => api.post('/leaves', data),
  updateStatus: (id, data) => api.put(`/leaves/${id}/status`, data),
};

export const timetableAPI = {
  getTimetable: (params) => api.get('/timetable', { params }),
  getStudentWeekly: () => api.get('/timetable/student'),
  getFacultyWeekly: () => api.get('/timetable/faculty'),
  save: (data) => api.post('/timetable', data),
  delete: (id) => api.delete(`/timetable/${id}`),
};

export const placementAPI = {
  getOverview: (params) => api.get('/placements/overview', { params }),
  getDrives: (params) => api.get('/placements/drives', { params }),
  getDriveById: (id) => api.get(`/placements/drives/${id}`),
  createDrive: (data) => api.post('/placements/drives', data),
  updateDrive: (id, data) => api.put(`/placements/drives/${id}`, data),
  getEligibleStudents: (driveId) => api.get(`/placements/drives/${driveId}/eligible-students`),
  getRecords: (params) => api.get('/placements/records', { params }),
  apply: (payload) => api.post('/placements/apply', typeof payload === 'string' ? { driveId: payload } : payload),
  applyAll: () => api.post('/placements/apply-all'),
  updateApplication: (id, data) => api.put(`/placements/applications/${id}`, data),
  getMyApplications: () => api.get('/placements/my-applications'),
};

export const feeOfficerAPI = {
  getAll: () => api.get('/fees/officers'),
  create: (data) => api.post('/fees/officers', data),
  update: (id, data) => api.put(`/fees/officers/${id}`, data),
};

export const companyAPI = {
  getAll: (params) => api.get('/companies', { params }),
  create: (data) => api.post('/companies', data),
  update: (id, data) => api.put(`/companies/${id}`, data),
  delete: (id) => api.delete(`/companies/${id}`),
};

export const notificationAPI = {
  getAll: (params) => api.get('/notifications', { params }),
  markAsRead: (id) => api.put(`/notifications/${id}/read`),
  markAllAsRead: () => api.put('/notifications/read-all'),
  createAnnouncement: (data) => api.post('/notifications', data),
  update: (id, data) => api.put(`/notifications/${id}`, data),
  updateStatus: (id, status) => api.put(`/notifications/${id}/status`, { status }),
  delete: (id) => api.delete(`/notifications/${id}`),
};

export const aiAPI = {
  predictPerformance: (studentId) => api.post(`/predictions/performance/${studentId}`),
  predictPlacement: (studentId) => api.post(`/predictions/placement/${studentId}`),
  getAttendanceAnalytics: (params) => api.get('/predictions/attendance-analytics', { params }),
};

export const chatbotAPI = {
  sendMessage: (message) => api.post('/chatbot/message', { message }),
  getHistory: () => api.get('/chatbot/history'),
  clearHistory: () => api.delete('/chatbot/history'),
  getInsights: () => api.get('/chatbot/insights'),
};

export default api;
