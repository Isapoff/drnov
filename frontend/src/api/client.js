import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
})

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Redirect to login on 401
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

// ─── Auth ──────────────────────────────────────────────────
export const authApi = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  me: () => api.get('/auth/me'),
}

// ─── Patients ──────────────────────────────────────────────
export const patientsApi = {
  list:         (params) => api.get('/patients', { params }),
  get:          (id) => api.get(`/patients/${id}`),
  create:       (data) => api.post('/patients', data),
  update:       (id, data) => api.patch(`/patients/${id}`, data),
  history:      (id, params) => api.get(`/patients/${id}/history`, { params }),
  branchSummary:(id) => api.get(`/patients/${id}/branch-summary`),
}

// ─── Medical Records (WRITE: doctors only) ─────────────────
export const recordsApi = {
  create: (data) => api.post('/records', data),
  update: (id, data) => api.patch(`/records/${id}`, data),
  delete: (id) => api.delete(`/records/${id}`),
}

// ─── Appointments ──────────────────────────────────────────
export const appointmentsApi = {
  list:   (params) => api.get('/appointments', { params }),
  create: (data) => api.post('/appointments', data),
  update: (id, data) => api.patch(`/appointments/${id}`, data),
  cancel: (id) => api.delete(`/appointments/${id}`),
}

// ─── Branches & Users ──────────────────────────────────────
export const branchesApi = {
  list: () => api.get('/branches'),
}
export const usersApi = {
  list:   (params) => api.get('/users', { params }),
  create: (data) => api.post('/users', data),
}

// ─── Dashboard ─────────────────────────────────────────────
export const dashboardApi = {
  get: () => api.get('/dashboard'),
}

export default api
