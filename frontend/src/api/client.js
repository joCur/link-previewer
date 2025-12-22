import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const client = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
client.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle auth errors
client.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  register: (email, password) =>
    client.post('/api/auth/register', { email, password }),
  login: (email, password) => {
    const formData = new URLSearchParams();
    formData.append('username', email);
    formData.append('password', password);
    return client.post('/api/auth/login', formData, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });
  },
  getMe: () => client.get('/api/auth/me'),
};

export const apiKeysApi = {
  list: () => client.get('/api/keys'),
  create: (name) => client.post('/api/keys', { name }),
  delete: (id) => client.delete(`/api/keys/${id}`),
};

export const metadataApi = {
  extract: (apiKey, url, options = {}) =>
    axios.post(
      `${API_URL}/api/metadata`,
      { url, ...options },
      { headers: { 'X-API-Key': apiKey } }
    ),
};

export default client;
