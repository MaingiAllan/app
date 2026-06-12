import axios from 'axios';
import { useAuthStore } from '../store/auth.store';

const API_URL = __DEV__
  ? 'http://10.0.2.2:4000/api'   // Android emulator → localhost
  : 'https://your-api.com/api';   // Replace with your production URL

export const api = axios.create({
  baseURL: API_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

// Attach access token to every request
api.interceptors.request.use(config => {
  const token = useAuthStore.getState().accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Auto-refresh on 401
let isRefreshing = false;
let failedQueue: any[] = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach(prom => error ? prom.reject(error) : prom.resolve(token));
  failedQueue = [];
};

api.interceptors.response.use(
  res => res,
  async err => {
    const original = err.config;

    if (err.response?.status === 401 && err.response?.data?.code === 'TOKEN_EXPIRED' && !original._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then(token => {
          original.headers.Authorization = `Bearer ${token}`;
          return api(original);
        });
      }

      original._retry = true;
      isRefreshing = true;

      try {
        const refreshToken = useAuthStore.getState().refreshToken;
        const { data } = await axios.post(`${API_URL}/auth/refresh`, { refreshToken });

        useAuthStore.getState().setTokens(data.accessToken, data.refreshToken);
        processQueue(null, data.accessToken);
        original.headers.Authorization = `Bearer ${data.accessToken}`;
        return api(original);
      } catch (refreshErr) {
        processQueue(refreshErr, null);
        useAuthStore.getState().logout();
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(err);
  }
);

// ─── Auth API ────────────────────────────────────────
export const authApi = {
  register: (data: RegisterPayload) => api.post('/auth/register', data),
  login:    (data: LoginPayload)    => api.post('/auth/login', data),
  logout:   (refreshToken: string)  => api.post('/auth/logout', { refreshToken }),
  getMe:    ()                      => api.get('/auth/me'),
};

// ─── Friends API ─────────────────────────────────────
export const friendsApi = {
  search:           (q: string)                => api.get(`/friends/search?q=${q}`),
  getAll:           ()                         => api.get('/friends'),
  getPending:       ()                         => api.get('/friends/requests/pending'),
  sendRequest:      (username: string)         => api.post('/friends/requests', { username }),
  respondToRequest: (requestId: string, action: 'accept' | 'reject') =>
    api.patch(`/friends/requests/${requestId}`, { action }),
  remove:           (friendId: string)         => api.delete(`/friends/${friendId}`),
};

// ─── Groups API ──────────────────────────────────────
export const groupsApi = {
  create:    (data: CreateGroupPayload) => api.post('/groups', data),
  getAll:    ()                         => api.get('/groups'),
  getOne:    (groupId: string)          => api.get(`/groups/${groupId}`),
  addMember: (groupId: string, userId: string) => api.post(`/groups/${groupId}/members`, { userId }),
  leave:     (groupId: string)          => api.delete(`/groups/${groupId}/leave`),
};

// ─── Types ───────────────────────────────────────────
export interface RegisterPayload {
  username: string;
  displayName: string;
  password: string;
  email?: string;
  phone?: string;
}

export interface LoginPayload {
  identifier: string;
  password: string;
}

export interface CreateGroupPayload {
  name: string;
  description?: string;
  memberIds: string[];
}
